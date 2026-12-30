# 月台 · Luna Pack 1.6

在 SillyTavern 里筛选备份、查看角色开场白和人设、迁移到另一套 SillyTavern 或 TauriTavern。可独立打开网页版。只使用自己的可信备份，生成的 ZIP 未加密，可能包含聊天、密钥和可执行扩展。

## 只装前端

在 SillyTavern「扩展 → 安装扩展」粘贴下面一整行，保留仓库名前的短横线。

```text
https://github.com/AstridS0525/-luna-pack.git
```

刷新酒馆，在扩展设置里找到「月台」的两个固定入口。

- **备份当前酒馆** 直接读取当前端口的月台清单，兼容 1.3 和 1.5 服务端。成功后显示原来的分类选择和导出页面。连接失败时会保留备份页面，显示原因和重新连接按钮。安卓设备上 8000 和 8001 可能是两套独立的酒馆，请检查对应目录。
- **跨酒馆搬家** 直接打开已有 ZIP 的筛选、预览和合并页面，无需月台服务端。没有后台权限时，先用酒馆自身的导出功能取得 ZIP。只想挑选单包内容，可取消「保留目标酒馆已有资料」。

不能使用 Git 时，下载源码 ZIP 并解压，把包含 manifest.json 的目录改名为 -luna-pack，放到 SillyTavern/public/scripts/extensions/third-party/ 下，确保 manifest.json 只在 -luna-pack 下一级。已有手装旧版时，先把旧的前端目录 luna-pack 移到酒馆外留底，避免重复按钮。保留原来的 plugins/luna-pack.mjs，无需重装旧版服务端。

## 独立使用

下载 [docs/index.html](docs/index.html) 的原始文件，用新版 Chrome 或 Edge 打开。无需启动酒馆。大包建议用电脑。若内嵌页无法打开或下载，请使用独立文件。独立网页在浏览器本地处理数据，不向外发送备份。请勿把个人备份放到仓库、网页目录或酒馆 public 下。

1. 选择迁往的平台。已有资料时保持「保留目标酒馆已有资料」开启。来源是想带走的备份，目标是接收端刚导出的完整备份。两份原包分别留底，操作期间暂停聊天。
2. 目标为 TauriTavern 时用「扩展 → 数据迁移」导出的原生归档。目标为 SillyTavern 时用月台含整份设置的备份。仅空酒馆才建议关闭保留选项。
3. 「挑选迁移内容」中可选角色与聊天、仅个人资料等。只迁一张卡时先清空自选，单独勾卡，查看已选。我的人设和酒馆助手脚本是分类入口。
4. 核对迁移时默认同名保留目标，也可以尽量保留两份并检查改名清单。另存新 ZIP。迁入 TauriTavern 时在数据迁移中导入新包，不解压。首次请用一张卡试迁，检查原资料、开场白、聊天和头像。导入可能覆盖同路径文件。
5. 同名聊天按文件处理，不拼接消息。群组、标签、世界书引用需要手动核对。目标已有插件配置优先，API 管理器、浏览器数据库和预设存档建议另用原插件导出。合并新增的全局脚本需要检查后手动启用，卡内和预设内脚本请带上原卡或预设。

支持标准单用户目录和未加密的 Store / Deflate ZIP，单文件上限 512 MB。没有流式保存能力的浏览器限制更严。不同客户端、扩展和手机版本可能有兼容性差异。

## 可选的本机备份服务

仅供自己管理的本机单用户 SillyTavern 默认管理员使用。无后台权限、托管端和 TauriTavern 可以跳过此节。启用服务端插件会运行 plugins 下的代码，请先检查全部插件来源。

1. 停止酒馆。将 [server/plugins/luna-pack.mjs](server/plugins/luna-pack.mjs) 复制到酒馆根目录下的 plugins/luna-pack.mjs。已有旧文件请先在其他目录留底。Git 安装前端不会自动更新这份文件。
2. 确认根目录 config.yaml 中 enableServerPlugins 为 true，重启后通过 localhost 或 127.0.0.1 访问。点「备份当前酒馆」才会请求文件清单。
3. 日常备份默认不含密钥文件、历史备份、缩略图和服务端项目。整份设置仍可能包含凭据。可以单独勾选额外项目。浏览器存档需另行处理。

## 可选的命令行备份与恢复

把 server 里的文件按相对路径复制到目标酒馆根目录，脚本应与 server.js 同级。建议 Node.js 20 以上。Windows 可使用 Luna-Backup.cmd 或 Luna-History.cmd，Termux 在酒馆根目录运行 node Luna-Backup.mjs。命令行备份不需要开启服务端插件。

恢复前先备份并关闭目标酒馆。将生成的 SillyTavern 月台 ZIP 解压到单独目录。Windows 把解压出的 luna.json 拖到 Luna-Restore.cmd 上。Termux 在目标根目录运行 node Luna-Restore.mjs 并按提示输入 luna.json 路径。选 1 只补缺失，已有设置会跳过。确认要写入合并后的设置时再选 2，工具会先备份冲突文件。恢复后重启检查。

## 静态网站

如需 GitHub Pages，仓库管理员可在 Settings → Pages 选择 Deploy from a branch，指定 main 和 /docs，保存后使用 GitHub 提供的网址。只发布工具页，禁止提交自己的 ZIP 或设置文件。
