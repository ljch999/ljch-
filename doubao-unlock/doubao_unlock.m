// 豆包 解锁 + 粉蓝二次元主题 dylib（纯 runtime swizzle，无需 Logos）
// 编译：GitHub Actions（clang -target arm64-apple-ios14.0 -dynamiclib）
// 注入：全能签 → 选原版 IPA → 勾选 doubao_unlock.dylib
#import <Foundation/Foundation.h>
#import <objc/runtime.h>
#import <objc/message.h>
#import <UIKit/UIKit.h>
#import <dispatch/dispatch.h>

// ================= 会员/模式 解锁（原逻辑保留） =================

static BOOL keyLooksVip(NSString *k) {
    if (![k isKindOfClass:[NSString class]]) return NO;
    NSString *l = k.lowercaseString;
    for (NSString *w in @[@"think", @"reason", @"vip", @"member", @"premium", @"subscri", @"entitle", @"privilege",
                          @"pro_", @"_pro"]) {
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

// ================= 主题：樱花粉 + 薄荷蓝 =================

static inline void themeMap(CGFloat *r, CGFloat *g, CGFloat *b) {
    CGFloat R = *r, G = *g, B = *b;
    // 白 → 樱花白
    if (R > 0.94 && G > 0.94 && B > 0.94) { *r = 1.00; *g = 0.955; *b = 0.975; return; }
    // 黑保持（文字/深底）
    if (R < 0.15 && G < 0.15 && B < 0.15) return;
    // 蓝系主色 → 薄荷蓝
    if (B > R + 0.10 && B >= G - 0.02) { *r = 0.42; *g = 0.80; *b = 0.96; return; }
    // 橙红系 → 樱花粉
    if (R > B + 0.12 && R >= G - 0.05) { *r = 1.00; *g = 0.71; *b = 0.83; return; }
}

typedef id (*CWRFn)(id, SEL, CGFloat, CGFloat, CGFloat, CGFloat);
static CWRFn orig_cwr = NULL;
static id my_cwr(id self, SEL _cmd, CGFloat r, CGFloat g, CGFloat b, CGFloat a) {
    themeMap(&r, &g, &b);
    return orig_cwr(self, _cmd, r, g, b, a);
}

typedef id (*CWWFn)(id, SEL, CGFloat, CGFloat);
static CWWFn orig_cww = NULL;
static id my_cww(id self, SEL _cmd, CGFloat w, CGFloat a) {
    if (w > 0.94) {
        return orig_cwr(self, @selector(colorWithRed:green:blue:alpha:), 1.00, 0.955, 0.975, a);
    }
    return orig_cww(self, _cmd, w, a);
}

static CWRFn orig_p3 = NULL;
static id my_p3(id self, SEL _cmd, CGFloat r, CGFloat g, CGFloat b, CGFloat a) {
    themeMap(&r, &g, &b);
    return orig_p3(self, _cmd, r, g, b, a);
}

// ================= 启动插画 =================

typedef void (*MKAVFn)(id, SEL);
static MKAVFn orig_mkav = NULL;

static void showSplash(id window) {
    NSString *path = [[NSBundle mainBundle] pathForResource:@"theme_anime_splash" ofType:@"jpg"];
    if (!path) return;
    if (objc_getAssociatedObject(window, (void *)&showSplash)) return;
    objc_setAssociatedObject(window, (void *)&showSplash, @YES, OBJC_ASSOCIATION_RETAIN_NONATOMIC);

    Class uiImage = NSClassFromString(@"UIImage");
    Class uiImageView = NSClassFromString(@"UIImageView");
    if (!uiImage || !uiImageView) return;

    id img = ((id (*)(id, SEL, id))objc_msgSend)((id)uiImage, @selector(imageWithContentsOfFile:), path);
    if (!img) return;
    id imgv = ((id (*)(id, SEL, id))objc_msgSend)(
        ((id (*)(id, SEL))objc_msgSend)((id)uiImageView, @selector(alloc)),
        @selector(initWithImage:), img);
    if (!imgv) return;

    CGRect b = ((CGRect (*)(id, SEL))objc_msgSend)(window, @selector(bounds));
    ((void (*)(id, SEL, CGRect))objc_msgSend)(imgv, @selector(setFrame:), b);
    ((void (*)(id, SEL, long long))objc_msgSend)(imgv, @selector(setContentMode:), 2);
    ((void (*)(id, SEL, BOOL))objc_msgSend)(imgv, @selector(setUserInteractionEnabled:), NO);
    ((void (*)(id, SEL, unsigned long long))objc_msgSend)(imgv, @selector(setAutoresizingMask:), 0x3f);
    ((void (*)(id, SEL, id))objc_msgSend)(window, @selector(addSubview:), imgv);

    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(2.0 * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
        void (^anim)(void) = ^{
            ((void (*)(id, SEL, CGFloat))objc_msgSend)(imgv, @selector(setAlpha:), 0.0);
        };
        void (^done)(BOOL) = ^(BOOL f) {
            ((void (*)(id, SEL))objc_msgSend)(imgv, @selector(removeFromSuperview));
        };
        Class UIViewClass = NSClassFromString(@"UIView");
        if (UIViewClass) {
            ((void (*)(id, SEL, double, id, id))objc_msgSend)((id)UIViewClass,
                @selector(animateWithDuration:animations:completion:), 0.35, anim, done);
        } else {
            done(YES);
        }
    });
}

static void my_mkav(id self, SEL _cmd) {
    orig_mkav(self, _cmd);
    @try { showSplash(self); } @catch (id e) {}
}

// ================= 安装 =================

__attribute__((constructor)) static void doubao_unlock_init(void) {
    @autoreleasepool {
        // 会员解锁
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

        // 主题：UIColor 构造
        Class uc = NSClassFromString(@"UIColor");
        if (uc) {
            Method m = class_getClassMethod(uc, NSSelectorFromString(@"colorWithRed:green:blue:alpha:"));
            if (m) {
                orig_cwr = (CWRFn)method_getImplementation(m);
                method_setImplementation(m, (IMP)my_cwr);
            }
            Method mw = class_getClassMethod(uc, NSSelectorFromString(@"colorWithWhite:alpha:"));
            if (mw) {
                orig_cww = (CWWFn)method_getImplementation(mw);
                method_setImplementation(mw, (IMP)my_cww);
            }
            Method mp = class_getClassMethod(uc, NSSelectorFromString(@"colorWithDisplayP3Red:green:blue:alpha:"));
            if (mp) {
                orig_p3 = (CWRFn)method_getImplementation(mp);
                method_setImplementation(mp, (IMP)my_p3);
            }
        }

        // 启动插画
        Class wc = NSClassFromString(@"UIWindow");
        if (wc) {
            Method m = class_getInstanceMethod(wc, @selector(makeKeyAndVisible));
            if (m) {
                orig_mkav = (MKAVFn)method_getImplementation(m);
                method_setImplementation(m, (IMP)my_mkav);
            }
        }
    }
}
