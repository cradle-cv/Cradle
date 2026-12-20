CRADLE  群控  2.0   |   Windows 11 x64

1. 完整解压到个人文件夹，双击 Start.cmd。无需管理员权限。首次按 Y 从 python.org 与 Genymobile 官方发布页下载便携运行环境、scrcpy 和 ADB。文件校验成功后解压在同一文件夹。
2. 安卓打开 USB 调试，连接数据线，在手机上允许这台电脑。手机上出现权限弹窗时亲自核对。
3. iPhone 另装 Mirract，来源 https://github.com/RayrenSX/iPhoneMirror/releases 。在手机信任电脑，完成 USB 触控配置和投屏。关于页连续点版本五次，启用 Automation API，保留端口 17890。需要读取、截图、控制权限。输入文字还需要键盘与剪贴板写入权限。
4. 在终端粘贴 Mirract 的 API key 并回车（输入时不显示字符）。只用安卓就直接回车。请不要在共享屏幕时输入密钥。
5. 打开 https://www.cradle.art/qunkong ，将终端的 Pairing code 填入配对框。允许浏览器访问本机网络。
6. 打开投屏窗口后，回到网站，逐台点「实时」，只选择对应设备的独立窗口。对照手机截图核对绿框并确认，务必避免选错。不要最小化窗口，改变大小或方向后请重新绑定。
7. Skydive 在 ChatGPT 桌面端单独启动。先说「放大群控里 01 号手机，告诉我现在显示什么，不要点击」。画面确认无误后再尝试滚动。禁止让助手代为确认敏感动作。
8. 点击网页紧急停止，另行停止 Skydive 并关闭投屏窗口和终端。页面停止无法撤销已提交的操作。用完可关闭手机调试、控制和 API 权限。

编号只在本机 %LOCALAPPDATA%\CradleHub\slots.json 保存设备标识的摘要与机位号。删除该文件可以重置编号。
源码和上游说明
https://github.com/Genymobile/scrcpy
https://github.com/RayrenSX/iPhoneMirror/blob/main/docs/api/README.md
https://www.python.org/downloads/release/python-31312/
