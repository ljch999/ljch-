# 架构

控制端：iOS/Android 原生客户端。

被控端：Android 原生客户端（MediaProjection + 用户明确开启的 Accessibility Service）；iOS 使用系统允许的屏幕共享能力，系统级任意触控受 iOS 限制。

连接层：HTTPS/WebSocket 信令 + WebRTC。尽量点对点，必要时使用 TURN 中继。服务端默认不保存屏幕内容。

安全：一次性配对码、短期会话令牌、双端授权、可见会话状态、一键撤销。
