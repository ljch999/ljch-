#import <Foundation/Foundation.h>
#import <objc/runtime.h>
#import <CoreFoundation/CoreFoundation.h>

static NSString *const kJVMagicKey = @"JVVipHandled";
static IMP gOrigJSON = NULL;
static IMP gOrigSetProtocolClasses = NULL;
static IMP gOrigDefaultConfig = NULL;
static IMP gOrigEphemeralConfig = NULL;
static IMP gOrigBoolForKey = NULL;
static IMP gOrigObjForKey = NULL;
static IMP gOrigIntForKey = NULL;
static IMP gOrigStringForKey = NULL;

static BOOL JVIsBool(id v) {
    return v != nil && CFGetTypeID((__bridge CFTypeRef)v) == CFBooleanGetTypeID();
}

static BOOL JVKeyIsVip(NSString *k) {
    return [k isKindOfClass:[NSString class]] && [[k lowercaseString] containsString:@"vip"];
}

static id JVForceVip(id obj) {
    if ([obj isKindOfClass:[NSDictionary class]]) {
        NSDictionary *src = (NSDictionary *)obj;
        NSMutableDictionary *d = [NSMutableDictionary dictionaryWithCapacity:src.count];
        for (id k in src) {
            id v = src[k];
            id nv = v;
            if ([v isKindOfClass:[NSDictionary class]] || [v isKindOfClass:[NSArray class]]) {
                nv = JVForceVip(v);
            }
            if ([k isKindOfClass:[NSString class]]) {
                NSString *lk = [(NSString *)k lowercaseString];
                if ([lk containsString:@"vip"]) {
                    BOOL isExpire = [lk containsString:@"expire"] || [lk containsString:@"endtime"] || [lk containsString:@"end_time"] || [lk containsString:@"valid"];
                    if (isExpire) {
                        if ([v isKindOfClass:[NSNumber class]] && !JVIsBool(v)) {
                            double cur = [v doubleValue];
                            if (cur > 100000000000.0) {
                                if (cur < 4102444800000.0) nv = @(4102444800000LL);
                            } else if (cur < 4102444800.0) {
                                nv = @(4102444800LL);
                            }
                        } else if ([v isKindOfClass:[NSString class]]) {
                            nv = @"2099-12-31 23:59:59";
                        } else if (JVIsBool(v)) {
                            nv = @YES;
                        }
                    } else if (JVIsBool(v)) {
                        nv = @YES;
                    }
                }
            }
            if (k) d[k] = nv;
        }
        return d;
    }
    if ([obj isKindOfClass:[NSArray class]]) {
        NSArray *src = (NSArray *)obj;
        NSMutableArray *a = [NSMutableArray arrayWithCapacity:src.count];
        for (id v in src) {
            if ([v isKindOfClass:[NSDictionary class]] || [v isKindOfClass:[NSArray class]]) [a addObject:JVForceVip(v)];
            else [a addObject:v];
        }
        return a;
    }
    return obj;
}

static BOOL JVDataMentionsVip(NSData *data) {
    static NSData *needles[3];
    static dispatch_once_t once;
    dispatch_once(&once, ^{
        needles[0] = [@"vip" dataUsingEncoding:NSUTF8StringEncoding];
        needles[1] = [@"Vip" dataUsingEncoding:NSUTF8StringEncoding];
        needles[2] = [@"VIP" dataUsingEncoding:NSUTF8StringEncoding];
    });
    for (int i = 0; i < 3; i++) {
        if ([data rangeOfData:needles[i] options:0 range:NSMakeRange(0, data.length)].location != NSNotFound) return YES;
    }
    return NO;
}

static NSData *JVTransformJSONData(NSData *data) {
    if (data.length < 8 || data.length > 4000000) return data;
    if (!JVDataMentionsVip(data)) return data;
    const unsigned char *p = data.bytes;
    NSUInteger i = 0;
    while (i < data.length && (p[i] == ' ' || p[i] == '\n' || p[i] == '\r' || p[i] == '\t' || p[i] == 0xef || p[i] == 0xbb || p[i] == 0xbf)) i++;
    if (i >= data.length || (p[i] != '{' && p[i] != '[')) return data;
    NSError *e = nil;
    id obj = [NSJSONSerialization JSONObjectWithData:data options:0 error:&e];
    if (!obj) return data;
    id nv = JVForceVip(obj);
    if (!nv) return data;
    NSData *out = [NSJSONSerialization dataWithJSONObject:nv options:0 error:&e];
    if (!out) return data;
    NSLog(@"[JVip] patched vip json (%lu -> %lu)", (unsigned long)data.length, (unsigned long)out.length);
    return out;
}

@interface JVVipProtocol : NSURLProtocol
@property (nonatomic, strong) NSURLSessionDataTask *jvTask;
@end

@implementation JVVipProtocol

+ (BOOL)canInitWithRequest:(NSURLRequest *)request {
    NSString *host = request.URL.host.lowercaseString;
    if (!host.length) return NO;
    if ([host rangeOfString:@"linkisai"].location == NSNotFound) return NO;
    if ([NSURLProtocol propertyForKey:kJVMagicKey inRequest:request]) return NO;
    return YES;
}

+ (NSURLRequest *)canonicalRequestForRequest:(NSURLRequest *)request {
    return request;
}

- (void)startLoading {
    NSMutableURLRequest *mreq = [self.request mutableCopy];
    [NSURLProtocol setProperty:@YES forKey:kJVMagicKey inRequest:mreq];
    NSURLSessionConfiguration *cfg = [NSURLSessionConfiguration ephemeralSessionConfiguration];
    NSURLSession *session = [NSURLSession sessionWithConfiguration:cfg];
    __weak JVVipProtocol *ws = self;
    self.jvTask = [session dataTaskWithRequest:mreq completionHandler:^(NSData *data, NSURLResponse *response, NSError *error) {
        JVVipProtocol *s = ws;
        if (!s) return;
        if (error) {
            [s.client URLProtocol:s didFailWithError:error];
            return;
        }
        NSData *out = data;
        if ([response isKindOfClass:[NSHTTPURLResponse class]]) {
            NSInteger code = ((NSHTTPURLResponse *)response).statusCode;
            if (code >= 200 && code < 300 && data.length > 0) {
                out = JVTransformJSONData(data);
            }
        }
        [s.client URLProtocol:s didReceiveResponse:response cacheStoragePolicy:NSURLCacheStorageAllowed];
        if (out.length) [s.client URLProtocol:s didLoadData:out];
        [s.client URLProtocolDidFinishLoading:s];
    }];
    [self.jvTask resume];
}

- (void)stopLoading {
    [self.jvTask cancel];
    self.jvTask = nil;
}

@end

static void JVAddProtocol(NSURLSessionConfiguration *c) {
    if (!c || !gOrigSetProtocolClasses) return;
    Class me = [JVVipProtocol class];
    NSArray *cur = c.protocolClasses;
    if (cur && [cur containsObject:me]) return;
    NSMutableArray *a = [NSMutableArray arrayWithObject:me];
    if (cur) [a addObjectsFromArray:cur];
    ((void (*)(id, SEL, NSArray *))gOrigSetProtocolClasses)(c, @selector(setProtocolClasses:), a);
}

static void JVSetProtocolClasses(id self, SEL _cmd, NSArray *classes) {
    Class me = [JVVipProtocol class];
    if (!classes) classes = @[];
    if (![classes containsObject:me]) {
        NSMutableArray *a = [NSMutableArray arrayWithObject:me];
        [a addObjectsFromArray:classes];
        classes = a;
    }
    ((void (*)(id, SEL, NSArray *))gOrigSetProtocolClasses)(self, _cmd, classes);
}

static NSURLSessionConfiguration *JVDefaultConfig(id self, SEL _cmd) {
    NSURLSessionConfiguration *c = ((id (*)(id, SEL))gOrigDefaultConfig)(self, _cmd);
    JVAddProtocol(c);
    return c;
}

static NSURLSessionConfiguration *JVEphemeralConfig(id self, SEL _cmd) {
    NSURLSessionConfiguration *c = ((id (*)(id, SEL))gOrigEphemeralConfig)(self, _cmd);
    JVAddProtocol(c);
    return c;
}

static id JVJSONObjectWithData(id self, SEL _cmd, NSData *data, NSUInteger opts, NSError **err) {
    id obj = ((id (*)(id, SEL, NSData *, NSUInteger, NSError **))gOrigJSON)(self, _cmd, data, opts, err);
    if (!obj || !data || data.length < 8) return obj;
    if (!JVDataMentionsVip(data)) return obj;
    id nv = JVForceVip(obj);
    return nv ?: obj;
}

static BOOL JVBoolForKey(id self, SEL _cmd, NSString *key) {
    if (JVKeyIsVip(key)) return YES;
    return ((BOOL (*)(id, SEL, NSString *))gOrigBoolForKey)(self, _cmd, key);
}

static NSInteger JVIntForKey(id self, SEL _cmd, NSString *key) {
    if (JVKeyIsVip(key)) {
        return [[key lowercaseString] containsString:@"expire"] ? (NSInteger)4102444800LL : 1;
    }
    return ((NSInteger (*)(id, SEL, NSString *))gOrigIntForKey)(self, _cmd, key);
}

static id JVObjectForKey(id self, SEL _cmd, NSString *key) {
    id v = ((id (*)(id, SEL, NSString *))gOrigObjForKey)(self, _cmd, key);
    if (JVKeyIsVip(key) && v && JVIsBool(v) && ![v boolValue]) return @YES;
    return v;
}

static NSString *JVStringForKey(id self, SEL _cmd, NSString *key) {
    id v = ((id (*)(id, SEL, NSString *))gOrigStringForKey)(self, _cmd, key);
    if (!v && JVKeyIsVip(key) && [[key lowercaseString] containsString:@"expire"]) return @"2099-12-31 23:59:59";
    return v;
}

static void JVHook(BOOL isClass, Class cls, SEL sel, IMP newImp, IMP *orig) {
    Method m = isClass ? class_getClassMethod(cls, sel) : class_getInstanceMethod(cls, sel);
    if (!m) return;
    if (orig && !*orig) *orig = method_getImplementation(m);
    method_setImplementation(m, newImp);
}

@interface JVLoader : NSObject
@end

@implementation JVLoader

+ (void)load {
    static dispatch_once_t onceToken;
    dispatch_once(&onceToken, ^{
        Class cfg = [NSURLSessionConfiguration class];
        JVHook(NO, cfg, @selector(setProtocolClasses:), (IMP)JVSetProtocolClasses, &gOrigSetProtocolClasses);
        JVHook(YES, cfg, @selector(defaultSessionConfiguration), (IMP)JVDefaultConfig, &gOrigDefaultConfig);
        JVHook(YES, cfg, @selector(ephemeralSessionConfiguration), (IMP)JVEphemeralConfig, &gOrigEphemeralConfig);
        JVHook(YES, [NSJSONSerialization class], @selector(JSONObjectWithData:options:error:), (IMP)JVJSONObjectWithData, &gOrigJSON);
        Class ud = [NSUserDefaults class];
        JVHook(NO, ud, @selector(boolForKey:), (IMP)JVBoolForKey, &gOrigBoolForKey);
        JVHook(NO, ud, @selector(integerForKey:), (IMP)JVIntForKey, &gOrigIntForKey);
        JVHook(NO, ud, @selector(objectForKey:), (IMP)JVObjectForKey, &gOrigObjForKey);
        JVHook(NO, ud, @selector(stringForKey:), (IMP)JVStringForKey, &gOrigStringForKey);
        NSLog(@"[JVip] loaded");
    });
}

@end
