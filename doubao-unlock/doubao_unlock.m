// 豆包「模式/会员」解锁 tweak（客户端层）
// 编译：GitHub Actions 的 doubao-build workflow（Theos）
// 注入：全能签 → 选豆包原版 IPA → 勾选本 dylib
#import <Foundation/Foundation.h>
#import <UIKit/UIKit.h>

static BOOL keyLooksVip(NSString *k) {
    NSString *l = k.lowercaseString;
    for (NSString *w in @[@"vip", @"member", @"pro", @"premium", @"subscri", @"pay", @"entitle"]) {
        if ([l containsString:w]) return YES;
    }
    return NO;
}

static void patchDeep(id obj, int depth) {
    if (!obj || depth > 8) return;
    if ([obj isKindOfClass:[NSMutableDictionary class]] || [obj isKindOfClass:[NSDictionary class]]) {
        NSMutableDictionary *d = ([obj isKindOfClass:[NSMutableDictionary class]]) ? obj : nil;
        for (id k in [(NSDictionary *)obj allKeys]) {
            id v = [(NSDictionary *)obj objectForKey:k];
            if ([k isKindOfClass:[NSString class]] && keyLooksVip(k)) {
                if (d) {
                    if ([v isKindOfClass:[NSNumber class]]) d[k] = @(1);
                    else if ([v isKindOfClass:[NSNull class]]) d[k] = @"1";
                    else if ([v isKindOfClass:[NSString class]]) {
                        NSString *s = [v lowercaseString];
                        if ([s isEqualToString:@"0"] || [s isEqualToString:@"false"] || [s isEqualToString:@"none"] ||
                            [s isEqualToString:@"free"] || [s isEqualToString:@"normal"] || [s isEqualToString:@"normal_user"])
                            d[k] = @"1";
                    }
                }
                continue;
            }
            patchDeep(v, depth + 1);
        }
    } else if ([obj isKindOfClass:[NSMutableArray class]] || [obj isKindOfClass:[NSArray class]]) {
        for (id v in (NSArray *)obj) patchDeep(v, depth + 1);
    }
}

%hook NSJSONSerialization
+ (id)JSONObjectWithData:(NSData *)data options:(NSJSONReadingOptions)opt error:(NSError **)err {
    id obj = %orig;
    @try {
        if ([obj isKindOfClass:[NSDictionary class]]) {
            NSMutableDictionary *m = [NSMutableDictionary dictionaryWithDictionary:obj];
            patchDeep(m, 0);
            for (NSString *k in @[@"user", @"data", @"profile", @"member", @"vip", @"user_info", @"userInfo"]) {
                if (m[k] && [m[k] isKindOfClass:[NSMutableDictionary class]]) patchDeep(m[k], 1);
            }
            return m;
        }
        patchDeep(obj, 0);
    } @catch (id e) {}
    return obj;
}
%end

%hook NSUserDefaults
- (id)objectForKey:(NSString *)key {
    id v = %orig;
    if (key && keyLooksVip(key)) {
        if ([v isKindOfClass:[NSNumber class]] && [v intValue] == 0) return @(1);
        if ([v isKindOfClass:[NSString class]]) {
            NSString *s = [v lowercaseString];
            if ([s isEqualToString:@"0"] || [s isEqualToString:@"free"]) return @"1";
        }
    }
    return v;
}
- (BOOL)boolForKey:(NSString *)key {
    if (key && keyLooksVip(key)) return YES;
    return %orig;
}
%end
