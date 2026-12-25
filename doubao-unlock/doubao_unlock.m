// 豆包「模式/会员」解锁 tweak（客户端层）—— 纯 runtime swizzle，无需 Logos/theos
// 编译：GitHub Actions（ubuntu + clang + lld）：clang -target arm64-apple-ios14.0 -dynamiclib
// 注入：全能签 → 选原版 IPA → 勾选 doubao_unlock.dylib
#import <Foundation/Foundation.h>
#import <objc/runtime.h>

static BOOL keyLooksVip(NSString *k) {
    if (![k isKindOfClass:[NSString class]]) return NO;
    NSString *l = k.lowercaseString;
    for (NSString *w in @[@"vip", @"member", @"premium", @"subscri", @"entitle", @"privilege",
                          @"think", @"reason", @"pro_", @"_pro"]) {
        if ([l containsString:w]) return YES;
    }
    if ([l isEqualToString:@"pro"] || [l isEqualToString:@"ispro"] || [l isEqualToString:@"is_pro"]) return YES;
    return NO;
}

static id patchValue(id v) {
    if ([v isKindOfClass:[NSNumber class]]) {
        return ([v intValue] == 0) ? @(1) : v;
    }
    if ([v isKindOfClass:[NSString class]]) {
        NSString *s = [v lowercaseString];
        if ([s isEqualToString:@"0"] || [s isEqualToString:@"false"] || [s isEqualToString:@"none"] ||
            [s isEqualToString:@"free"] || [s isEqualToString:@"normal"] || [s isEqualToString:@"normal_user"] ||
            [s isEqualToString:@"guest"]) return @"1";
    }
    return v;
}

static id patchDeep(id obj, int depth) {
    if (!obj || depth > 8) return obj;
    if ([obj isKindOfClass:[NSDictionary class]]) {
        NSMutableDictionary *d = [NSMutableDictionary dictionaryWithDictionary:obj];
        for (id k in [obj allKeys]) {
            id v = [obj objectForKey:k];
            if ([k isKindOfClass:[NSString class]] && keyLooksVip(k)) d[k] = patchValue(v);
            else d[k] = patchDeep(v, depth + 1);
        }
        return d;
    }
    if ([obj isKindOfClass:[NSArray class]]) {
        NSMutableArray *a = [NSMutableArray arrayWithCapacity:[obj count]];
        for (id v in obj) [a addObject:patchDeep(v, depth + 1)];
        return a;
    }
    return obj;
}

static id (*orig_jsonObject)(id, SEL, NSData *, NSJSONReadingOptions, NSError **) = NULL;

static id my_jsonObject(id self, SEL _cmd, NSData *data, NSJSONReadingOptions opt, NSError **err) {
    id obj = orig_jsonObject(self, _cmd, data, opt, err);
    @try {
        if ([obj isKindOfClass:[NSDictionary class]] || [obj isKindOfClass:[NSArray class]]) {
            return patchDeep(obj, 0);
        }
    } @catch (id e) {}
    return obj;
}

static id (*orig_objectForKey)(id, SEL, NSString *) = NULL;
static id my_objectForKey(id self, SEL _cmd, NSString *key) {
    id v = orig_objectForKey(self, _cmd, key);
    if (keyLooksVip(key)) return patchValue(v);
    return v;
}

static BOOL (*orig_boolForKey)(id, SEL, NSString *) = NULL;
static BOOL my_boolForKey(id self, SEL _cmd, NSString *key) {
    if (keyLooksVip(key)) return YES;
    return orig_boolForKey(self, _cmd, key);
}

__attribute__((constructor)) static void doubao_unlock_init(void) {
    @autoreleasepool {
        Class js = objc_getClass("NSJSONSerialization");
        if (js) {
            Method m = class_getClassMethod(js, @selector(JSONObjectWithData:options:error:));
            if (m) {
                orig_jsonObject = (void *)method_getImplementation(m);
                method_setImplementation(m, (IMP)my_jsonObject);
            }
        }
        Class ud = objc_getClass("NSUserDefaults");
        if (ud) {
            Method m1 = class_getInstanceMethod(ud, @selector(objectForKey:));
            if (m1) {
                orig_objectForKey = (void *)method_getImplementation(m1);
                method_setImplementation(m1, (IMP)my_objectForKey);
            }
            Method m2 = class_getInstanceMethod(ud, @selector(boolForKey:));
            if (m2) {
                orig_boolForKey = (void *)method_getImplementation(m2);
                method_setImplementation(m2, (IMP)my_boolForKey);
            }
        }
    }
}
