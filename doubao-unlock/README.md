# 豆包 模式/会员 解锁 tweak

- 源码：`doubao_unlock.m`（hook NSJSONSerialization + NSUserDefaults，把 vip/member/pro/pay 类字段改成本地已开通）
- 构建：Actions → `build` → 下载 `doubao_unlock.dylib`
- 使用：全能签 → 选豆包原版 IPA → 勾选注入该 dylib → 签名安装
- 若字段没命中：抓包看豆包返回的会员字段名，加进 `keyLooksVip` 的关键词列表

服务端强校验的功能（云端算力、额度类模式）客户端改不出来。
