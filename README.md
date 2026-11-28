# 边缘证书状态装订与握手放行

演练边缘提供装载报告和握手观察，状态适配端独立投递带签名的状态记录，格式是 OCSP 状态语义的本地交换表示。

## 资料约定

certificates 用 issuerKey 与 serial 标识证书，chain 是客户端可识别的信任链 ID。clients 表明客户端实际信任的链。statusSigners 列明已登记的委托范围及时间窗。responses.body 是原始 UTF-8 JSON 文本，signature 是其 Ed25519 签名；key 仅为查找候选公钥的标识。thisUpdate、nextUpdate、revokedAt 是有效性时钟上的相对秒，arrival 是实际到达时刻。同一证书的状态可由多个获委托签发者报告。
policies 以 site 和请求用途给出状态约束。loads 是入口报告的实际装载，handshakes 说明客户端、入口、证书链及响应证明的实际观察，session=旧标识时模拟恢复。requestObservations 是试图在指定连接提交操作的事件。

资料均为合成，位于 `data/records.json`。原始媒体、报文或分片在需要时由记录引用。各类输入的时间表示到达时刻或各自声明的时刻，按字段含义读取。

## 本地运行

需要 Node.js 22。使用标准库，无需下载 npm 依赖。运行 `npm test` 检查约定中的真实数据和本地观察入口。用 `npm run peer -- 0` 启动原始观察端，它输出随机选取的回环地址。向 `/observe` POST 合成消息会收到 202。用 GET `/observations` 查本次进程原样收到的 Base64 字节。可分别启动不同角色的观察端。

同行和观察端只提供既有输入、回执数据与实际收发观察。
