import Cocoa
import WebKit
import Darwin
import UniformTypeIdentifiers

let demoDir = ProcessInfo.processInfo.environment["INKORA_APP_DIR"]
    ?? ProcessInfo.processInfo.environment["INKORA_DEMO_DIR"]
    ?? (NSHomeDirectory() + "/apps/inkora-demo")
let baseURL = URL(string: "http://127.0.0.1:4173/")!
let appURL = URL(string: "http://127.0.0.1:4173/?native=1")!

final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    var window: NSWindow!
    var webView: WKWebView!
    var serverProcess: Process?
    var themeMenuItems: [String: NSMenuItem] = [:]
    var widthMenuItems: [String: NSMenuItem] = [:]
    var outlineMenuItem: NSMenuItem?
    var pendingOpenURL: URL?

    func applicationDidFinishLaunching(_ notification: Notification) {
        buildMenu()

        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.preferences.isElementFullscreenEnabled = true
        config.userContentController.add(self, name: "inkoraTheme")

        webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.autoresizingMask = [.width, .height]
        webView.addObserver(self, forKeyPath: #keyPath(WKWebView.title), options: [.new], context: nil)

        let frame = NSRect(x: 0, y: 0, width: 1200, height: 860)
        window = NSWindow(
            contentRect: frame,
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered,
            defer: false
        )
        window.title = "Inkora"
        window.minSize = NSSize(width: 520, height: 480)
        window.contentView = webView
        window.center()
        window.setFrameAutosaveName("InkoraMainWindow")
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)

        DispatchQueue.global(qos: .userInitiated).async {
            self.ensureServer()
            let up = self.isServerUp()
            DispatchQueue.main.async {
                if up {
                    self.webView.load(URLRequest(url: appURL))
                } else {
                    self.webView.loadHTMLString(self.errorHTML(), baseURL: nil)
                }
            }
        }
    }

    func applicationWillTerminate(_ notification: Notification) {
        if let proc = serverProcess, proc.isRunning {
            proc.terminate()
        }
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
        return true
    }

    // MARK: - Opening .md files from Finder / "Open With"

    func application(_ application: NSApplication, open urls: [URL]) {
        let markdownExtensions = ["md", "markdown", "mdown", "mkd"]
        guard let url = urls.first(where: { markdownExtensions.contains($0.pathExtension.lowercased()) }) else { return }
        if webView != nil, webView.url != nil {
            openMarkdownURL(url)
        } else {
            pendingOpenURL = url
        }
    }

    func openMarkdownURL(_ url: URL) {
        guard let text = try? String(contentsOf: url, encoding: .utf8) else {
            NSLog("Inkora: could not read markdown file \(url.path)")
            return
        }
        loadMarkdownText(text, name: url.lastPathComponent)
    }

    func loadMarkdownText(_ text: String, name: String) {
        let payload = [text, name]
        guard let data = try? JSONSerialization.data(withJSONObject: payload),
              let json = String(data: data, encoding: .utf8) else { return }
        let js = "(function(){var a=\(json);var n=0;function go(){if(window.__inkoraDemo){window.__inkoraDemo.openMarkdownText.apply(null,a);}else if(n++<80){setTimeout(go,100);}}go();})()"
        evaluate(js)
    }

    // MARK: - Local preview server

    func isServerUp() -> Bool {
        var request = URLRequest(url: baseURL)
        request.httpMethod = "HEAD"
        request.timeoutInterval = 0.8
        request.cachePolicy = .reloadIgnoringLocalAndRemoteCacheData
        let sem = DispatchSemaphore(value: 0)
        var ok = false
        URLSession.shared.dataTask(with: request) { _, response, _ in
            if let http = response as? HTTPURLResponse, http.statusCode == 200 {
                ok = true
            }
            sem.signal()
        }.resume()
        _ = sem.wait(timeout: .now() + 1.2)
        return ok
    }

    func ensureServer() {
        if isServerUp() { return }
        let nodeCandidates = [
            ProcessInfo.processInfo.environment["INKORA_NODE"],
            "/opt/homebrew/bin/node",
            "/usr/local/bin/node",
            "/usr/bin/node",
        ].compactMap { $0 }.filter { FileManager.default.fileExists(atPath: $0) }
        let viteBin = demoDir + "/node_modules/vite/bin/vite.js"
        guard let nodePath = nodeCandidates.first,
              FileManager.default.fileExists(atPath: viteBin) else {
            NSLog("Inkora: node or vite not found at expected paths")
            return
        }

        let proc = Process()
        proc.executableURL = URL(fileURLWithPath: nodePath)
        proc.arguments = [viteBin, "preview", "--host", "127.0.0.1", "--port", "4173"]
        proc.currentDirectoryURL = URL(fileURLWithPath: demoDir)
        var env = ProcessInfo.processInfo.environment
        env["PATH"] = "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
        env["HOME"] = NSHomeDirectory()
        proc.environment = env

        let logPath = demoDir + "/preview.log"
        FileManager.default.createFile(atPath: logPath, contents: nil)
        if let fh = FileHandle(forWritingAtPath: logPath) {
            proc.standardOutput = fh
            proc.standardError = fh
        }
        proc.standardInput = FileHandle.nullDevice

        do {
            try proc.run()
            serverProcess = proc
            try? "\(proc.processIdentifier)\n".write(toFile: demoDir + "/preview.pid", atomically: true, encoding: .utf8)
            for _ in 0..<60 {
                if isServerUp() { return }
                usleep(150_000)
            }
        } catch {
            NSLog("Inkora: failed to launch preview server: \(error)")
        }
    }

    func errorHTML() -> String {
        return """
        <html><head><meta charset="utf-8"></head>
        <body style="font-family:-apple-system;padding:48px;background:#f3f5f9;color:#1f2328">
        <h2>无法启动 Inkora 本地服务</h2>
        <p>请确认 Node.js 与 <code>\(demoDir)</code> 存在，然后在终端手动运行：</p>
        <pre style="background:#fff;padding:16px;border-radius:8px">cd \(demoDir) && ./node_modules/.bin/vite preview --host 127.0.0.1 --port 4173</pre>
        </body></html>
        """
    }

    // MARK: - Navigation, title & JS panels

    override func observeValue(forKeyPath keyPath: String?, of object: Any?, change: [NSKeyValueChangeKey : Any]?, context: UnsafeMutableRawPointer?) {
        if keyPath == "title", let wv = object as? WKWebView, wv === webView {
            let t = wv.title ?? ""
            DispatchQueue.main.async {
                self.window?.title = t.isEmpty ? "Inkora" : "Inkora — \(t)"
            }
        } else {
            super.observeValue(forKeyPath: keyPath, of: object, change: change, context: context)
        }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        if let pending = pendingOpenURL {
            pendingOpenURL = nil
            openMarkdownURL(pending)
        }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        NSLog("Inkora: navigation failed: \(error.localizedDescription)")
    }

    func webView(
        _ webView: WKWebView,
        runJavaScriptAlertPanelWithMessage message: String,
        initiatedByFrame frame: WKFrameInfo,
        completionHandler: @escaping () -> Void
    ) {
        let alert = NSAlert()
        alert.messageText = message
        alert.addButton(withTitle: "OK")
        alert.beginSheetModal(for: window) { _ in completionHandler() }
    }

    func webView(
        _ webView: WKWebView,
        runJavaScriptConfirmPanelWithMessage message: String,
        initiatedByFrame frame: WKFrameInfo,
        completionHandler: @escaping (Bool) -> Void
    ) {
        let alert = NSAlert()
        alert.messageText = message
        alert.addButton(withTitle: "确定")
        alert.addButton(withTitle: "取消")
        alert.beginSheetModal(for: window) { response in
            completionHandler(response == .alertFirstButtonReturn)
        }
    }

    func webView(
        _ webView: WKWebView,
        runJavaScriptTextInputPanelWithPrompt prompt: String,
        defaultText: String?,
        initiatedByFrame frame: WKFrameInfo,
        completionHandler: @escaping (String?) -> Void
    ) {
        let alert = NSAlert()
        alert.messageText = prompt
        alert.addButton(withTitle: "确定")
        alert.addButton(withTitle: "取消")
        let input = NSTextField(frame: NSRect(x: 0, y: 0, width: 280, height: 24))
        input.stringValue = defaultText ?? ""
        alert.accessoryView = input
        alert.beginSheetModal(for: window) { response in
            completionHandler(response == .alertFirstButtonReturn ? input.stringValue : nil)
        }
    }

    func webView(
        _ webView: WKWebView,
        runOpenPanelWith parameters: WKOpenPanelParameters,
        initiatedByFrame frame: WKFrameInfo,
        completionHandler: @escaping ([URL]?) -> Void
    ) {
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.canChooseDirectories = parameters.allowsDirectories
        panel.canChooseFiles = true
        panel.beginSheetModal(for: window) { response in
            completionHandler(response == .OK ? panel.urls : nil)
        }
    }

    func webView(
        _ webView: WKWebView,
        decidePolicyFor navigationAction: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        if navigationAction.targetFrame == nil,
           let url = navigationAction.request.url,
           url.scheme != "about" {
            NSWorkspace.shared.open(url)
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    // MARK: - UI state from the page (theme / outline / width)

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "inkoraTheme",
              let body = message.body as? [String: Any] else { return }
        if let theme = body["theme"] as? String {
            for (id, item) in themeMenuItems {
                item.state = (id == theme) ? .on : .off
            }
        }
        if let outline = body["outline"] as? NSNumber {
            outlineMenuItem?.state = outline.boolValue ? .on : .off
        }
        if let width = body["width"] as? String {
            for (id, item) in widthMenuItems {
                item.state = (id == width) ? .on : .off
            }
        }
    }

    // MARK: - Actions

    @objc func reloadPage(_ sender: Any?) {
        webView.reload()
    }

    @objc func toggleWindowFullScreen(_ sender: Any?) {
        window.toggleFullScreen(sender)
    }

    @objc func printPage(_ sender: Any?) {
        guard let webView = webView else { return }
        let op = webView.printOperation(with: NSPrintInfo.shared)
        op.showsPrintPanel = true
        op.showsProgressPanel = true
        op.run()
    }

    @objc func exportMarkdown(_ sender: Any?) {
        webView.evaluateJavaScript("window.__inkoraMenu && window.__inkoraMenu.getMarkdown ? window.__inkoraMenu.getMarkdown() : ''") { result, error in
            if let error = error {
                NSLog("Inkora: markdown export failed: \(error.localizedDescription)")
                return
            }
            let markdown = (result as? String) ?? ""
            let panel = NSSavePanel()
            let currentTitle = self.webView.title ?? ""
            if currentTitle.lowercased().hasSuffix(".md") {
                panel.nameFieldStringValue = currentTitle
            } else {
                panel.nameFieldStringValue = "inkora.md"
            }
            panel.allowedContentTypes = [UTType(filenameExtension: "md") ?? UTType.plainText]
            panel.beginSheetModal(for: self.window) { response in
                guard response == .OK, let url = panel.url else { return }
                do {
                    try markdown.write(to: url, atomically: true, encoding: .utf8)
                } catch {
                    NSLog("Inkora: could not save markdown: \(error.localizedDescription)")
                }
            }
        }
    }

    @objc func runBridgeAction(_ sender: NSMenuItem) {
        guard let js = sender.representedObject as? String else { return }
        evaluate(js)
    }

    func evaluate(_ js: String) {
        webView?.evaluateJavaScript(js) { _, error in
            if let error = error {
                NSLog("Inkora: JS action failed: \(error.localizedDescription)")
            }
        }
    }

    // MARK: - Menu helpers

    func bridge(_ call: String) -> String {
        return "window.__inkoraMenu && window.__inkoraMenu.\(call)"
    }

    @discardableResult
    func addBridgeItem(_ menu: NSMenu, _ title: String, _ js: String, key: String = "", mods: NSEvent.ModifierFlags = [.command]) -> NSMenuItem {
        let item = NSMenuItem(title: title, action: #selector(runBridgeAction(_:)), keyEquivalent: key)
        if !key.isEmpty { item.keyEquivalentModifierMask = mods }
        item.target = self
        item.representedObject = js
        menu.addItem(item)
        return item
    }

    func addSelfItem(_ menu: NSMenu, _ title: String, _ action: Selector, key: String = "", mods: NSEvent.ModifierFlags = [.command]) {
        let item = NSMenuItem(title: title, action: action, keyEquivalent: key)
        if !key.isEmpty { item.keyEquivalentModifierMask = mods }
        item.target = self
        menu.addItem(item)
    }

    func addResponderItem(_ menu: NSMenu, _ title: String, _ action: Selector, key: String = "", mods: NSEvent.ModifierFlags = [.command]) {
        let item = NSMenuItem(title: title, action: action, keyEquivalent: key)
        if !key.isEmpty { item.keyEquivalentModifierMask = mods }
        menu.addItem(item)
    }

    func addSubmenu(_ menu: NSMenu, _ title: String) -> NSMenu {
        let parent = NSMenuItem(title: title, action: nil, keyEquivalent: "")
        let sub = NSMenu(title: title)
        parent.submenu = sub
        menu.addItem(parent)
        return sub
    }

    func buildMenu() {
        let main = NSMenu()

        // Application menu
        let appItem = NSMenuItem()
        main.addItem(appItem)
        let appMenu = NSMenu()
        addResponderItem(appMenu, "About Inkora", #selector(NSApplication.orderFrontStandardAboutPanel(_:)))
        appMenu.addItem(.separator())
        addResponderItem(appMenu, "Hide Inkora", #selector(NSApplication.hide(_:)), key: "h")
        addResponderItem(appMenu, "Hide Others", #selector(NSApplication.hideOtherApplications(_:)), key: "h", mods: [.command, .option])
        addResponderItem(appMenu, "Show All", #selector(NSApplication.unhideAllApplications(_:)))
        appMenu.addItem(.separator())
        addResponderItem(appMenu, "Quit Inkora", #selector(NSApplication.terminate(_:)), key: "q")
        appItem.submenu = appMenu

        // File
        let fileItem = NSMenuItem()
        main.addItem(fileItem)
        let fileMenu = NSMenu(title: "File")
        addBridgeItem(fileMenu, "New File", bridge("newFile()"), key: "n")
        addBridgeItem(fileMenu, "Clear", bridge("clearContent()"))
        addBridgeItem(fileMenu, "Reset to Sample", "window.__inkoraDemo && window.__inkoraDemo.reset()")
        fileMenu.addItem(.separator())
        addBridgeItem(fileMenu, "Open Markdown…", "window.__inkoraDemo && window.__inkoraDemo.openMarkdown()", key: "o")
        fileMenu.addItem(.separator())
        addBridgeItem(fileMenu, "Export HTML", bridge("exportHtml()"))
        addSelfItem(fileMenu, "Export Markdown…", #selector(exportMarkdown(_:)))
        addSelfItem(fileMenu, "Print…", #selector(printPage(_:)), key: "p")
        fileMenu.addItem(.separator())
        addResponderItem(fileMenu, "Close Window", #selector(NSWindow.performClose(_:)), key: "w")
        fileItem.submenu = fileMenu

        // Edit
        let editItem = NSMenuItem()
        main.addItem(editItem)
        let editMenu = NSMenu(title: "Edit")
        addBridgeItem(editMenu, "Undo", bridge("undo()"), key: "z")
        addBridgeItem(editMenu, "Redo", bridge("redo()"), key: "z", mods: [.command, .shift])
        editMenu.addItem(.separator())
        addResponderItem(editMenu, "Cut", Selector(("cut:")), key: "x")
        addResponderItem(editMenu, "Copy", Selector(("copy:")), key: "c")
        addResponderItem(editMenu, "Paste", Selector(("paste:")), key: "v")
        editMenu.addItem(.separator())
        addResponderItem(editMenu, "Select All", Selector(("selectAll:")), key: "a")
        editItem.submenu = editMenu

        // View
        let viewItem = NSMenuItem()
        main.addItem(viewItem)
        let viewMenu = NSMenu(title: "View")
        addBridgeItem(viewMenu, "Toggle Dark Mode", "window.__inkoraDemo && window.__inkoraDemo.toggleDark()")
        let themeMenu = addSubmenu(viewMenu, "Theme")
        let themeGroups: [[(String, String)]] = [
            [
                ("VS Code Dark", "vscode-dark"),
                ("One Dark", "one-dark"),
                ("Dracula", "dracula"),
                ("Tokyo Night", "tokyo-night"),
                ("Catppuccin Mocha", "catppuccin-mocha"),
                ("Gruvbox Dark", "gruvbox-dark"),
                ("GitHub Dark", "github-dark"),
                ("Night Owl", "night-owl"),
                ("Monokai", "monokai"),
                ("Nord", "nord"),
                ("Solarized Dark", "solarized"),
            ],
            [
                ("One Light", "one-light"),
                ("Catppuccin Latte", "catppuccin-latte"),
                ("Gruvbox Light", "gruvbox-light"),
                ("Solarized Light", "solarized-light"),
                ("GitHub Light", "github"),
            ],
            [
                ("Feishu Light", "feishu"),
                ("Eye Care", "eye"),
                ("Cream", "cream"),
                ("Sakura", "sakura"),
                ("Mint", "mint"),
                ("Sky Blue", "sky"),
                ("Mono", "mono"),
            ],
            [
                ("Dark", "dark"),
                ("Midnight Blue", "midnight"),
                ("Espresso", "espresso"),
                ("Aurora", "aurora"),
                ("Terminal Green", "terminal"),
            ],
            [
                ("Follow System", "auto"),
            ],
        ]
        for (index, group) in themeGroups.enumerated() {
            if index > 0 { themeMenu.addItem(.separator()) }
            for (label, id) in group {
                let item = addBridgeItem(themeMenu, label, "window.__inkoraDemo && window.__inkoraDemo.setTheme('\(id)')")
                themeMenuItems[id] = item
            }
        }
        let outlineItem = addBridgeItem(viewMenu, "Outline", "window.__inkoraDemo && window.__inkoraDemo.toggleOutline()", key: "o", mods: [.command, .option])
        outlineMenuItem = outlineItem
        let widthMenu = addSubmenu(viewMenu, "Page Width")
        let widthOptions: [(String, String)] = [
            ("840 px", "narrow"),
            ("1120 px", "standard"),
            ("1440 px", "wide"),
            ("1680 px", "width1680"),
            ("1920 px", "width1920"),
            ("2240 px", "width2240"),
            ("2560 px", "width2560"),
            ("自适应全宽", "full"),
        ]
        for (label, id) in widthOptions {
            let item = addBridgeItem(widthMenu, label, "window.__inkoraDemo && window.__inkoraDemo.setWidth('\(id)')")
            widthMenuItems[id] = item
        }
        viewMenu.addItem(.separator())
        addBridgeItem(viewMenu, "HTML Editor", bridge("exportHtml()"))
        addSelfItem(viewMenu, "Enter Full Screen", #selector(toggleWindowFullScreen(_:)), key: "f", mods: [.command, .control])
        viewMenu.addItem(.separator())
        let styleMenu = addSubmenu(viewMenu, "Paragraph Style")
        addBridgeItem(styleMenu, "Normal Text", bridge("setParagraph()"))
        addBridgeItem(styleMenu, "Heading 1", bridge("toggleHeading(1)"))
        addBridgeItem(styleMenu, "Heading 2", bridge("toggleHeading(2)"))
        addBridgeItem(styleMenu, "Heading 3", bridge("toggleHeading(3)"))
        addBridgeItem(styleMenu, "Quote", bridge("toggleBlockquote()"))
        addBridgeItem(styleMenu, "Code Block", bridge("setCodeBlock()"))
        let fontMenu = addSubmenu(viewMenu, "Font Family")
        addBridgeItem(fontMenu, "Default", bridge("setFontFamily('')"))
        for family in ["Arial", "Georgia", "Times New Roman", "Roboto", "Verdana", "Courier New"] {
            addBridgeItem(fontMenu, family, bridge("setFontFamily('\(family)')"))
        }
        viewMenu.addItem(.separator())
        addSelfItem(viewMenu, "Reload Page", #selector(reloadPage(_:)), key: "r")
        viewItem.submenu = viewMenu

        // Insert
        let insertItem = NSMenuItem()
        main.addItem(insertItem)
        let insertMenu = NSMenu(title: "Insert")
        let uploadMenu = addSubmenu(insertMenu, "Upload File")
        addBridgeItem(uploadMenu, "Image", bridge("uploadFile('image')"))
        addBridgeItem(uploadMenu, "Video", bridge("uploadFile('video')"))
        addBridgeItem(uploadMenu, "Audio", bridge("uploadFile('audio')"))
        let embedMenu = addSubmenu(insertMenu, "Media Embed")
        addBridgeItem(embedMenu, "Image URL", bridge("openModal('image_url')"))
        addBridgeItem(embedMenu, "Video URL", bridge("openModal('video_url')"))
        addBridgeItem(embedMenu, "Audio URL", bridge("openModal('audio_url')"))
        addBridgeItem(embedMenu, "Animated GIF", bridge("openModal('gif')"))
        addBridgeItem(embedMenu, "Video Embed (YouTube)", bridge("openModal('video_embed')"))
        insertMenu.addItem(.separator())
        addBridgeItem(insertMenu, "Vector Shape", bridge("openModal('shape')"))
        addBridgeItem(insertMenu, "Math Formula (LaTeX)", bridge("openModal('math')"))
        insertMenu.addItem(.separator())
        let tableMenu = addSubmenu(insertMenu, "Table")
        for n in 2...6 {
            addBridgeItem(tableMenu, "\(n) × \(n) Table", bridge("insertTable(\(n), \(n))"))
        }
        addBridgeItem(insertMenu, "Link", bridge("openModal('link')"), key: "k")
        insertMenu.addItem(.separator())
        addBridgeItem(insertMenu, "Horizontal Line", bridge("insertHorizontalRule()"))
        addBridgeItem(insertMenu, "Code Block", bridge("setCodeBlock()"))
        addBridgeItem(insertMenu, "Callout", bridge("setCallout()"))
        insertItem.submenu = insertMenu

        // Format
        let formatItem = NSMenuItem()
        main.addItem(formatItem)
        let formatMenu = NSMenu(title: "Format")
        addBridgeItem(formatMenu, "Bold", bridge("toggleBold()"), key: "b")
        addBridgeItem(formatMenu, "Italic", bridge("toggleItalic()"), key: "i")
        addBridgeItem(formatMenu, "Underline", bridge("toggleUnderline()"), key: "u")
        addBridgeItem(formatMenu, "Strikethrough", bridge("toggleStrike()"))
        formatMenu.addItem(.separator())
        addBridgeItem(formatMenu, "Subscript", bridge("toggleSubscript()"))
        addBridgeItem(formatMenu, "Superscript", bridge("toggleSuperscript()"))
        formatMenu.addItem(.separator())
        let lineMenu = addSubmenu(formatMenu, "Line Spacing")
        for (label, value) in [("Single", "1"), ("1.15", "1.15"), ("1.5", "1.5"), ("Double", "2"), ("2.5", "2.5"), ("Triple", "3")] {
            addBridgeItem(lineMenu, label, bridge("setLineHeight('\(value)')"))
        }
        formatMenu.addItem(.separator())
        addBridgeItem(formatMenu, "Heading 1", bridge("toggleHeading(1)"))
        addBridgeItem(formatMenu, "Heading 2", bridge("toggleHeading(2)"))
        addBridgeItem(formatMenu, "Heading 3", bridge("toggleHeading(3)"))
        addBridgeItem(formatMenu, "Normal Text", bridge("setParagraph()"))
        formatMenu.addItem(.separator())
        addBridgeItem(formatMenu, "Clear Formatting", bridge("clearFormatting()"), key: "\\")
        formatItem.submenu = formatMenu

        // Tools
        let toolsItem = NSMenuItem()
        main.addItem(toolsItem)
        let toolsMenu = NSMenu(title: "Tools")
        addBridgeItem(toolsMenu, "Word Count", bridge("wordCount()"))
        toolsItem.submenu = toolsMenu

        // Help
        let helpItem = NSMenuItem()
        main.addItem(helpItem)
        let helpMenu = NSMenu(title: "Help")
        addBridgeItem(helpMenu, "Keyboard Shortcuts", bridge("shortcuts()"))
        addResponderItem(helpMenu, "About Inkora", #selector(NSApplication.orderFrontStandardAboutPanel(_:)))
        helpItem.submenu = helpMenu

        // Window
        let winItem = NSMenuItem()
        main.addItem(winItem)
        let winMenu = NSMenu(title: "Window")
        addResponderItem(winMenu, "Minimize", #selector(NSWindow.performMiniaturize(_:)), key: "m")
        addResponderItem(winMenu, "Zoom", #selector(NSWindow.performZoom(_:)))
        winMenu.addItem(.separator())
        addResponderItem(winMenu, "Bring All to Front", #selector(NSApplication.arrangeInFront(_:)))
        winItem.submenu = winMenu
        NSApp.windowsMenu = winMenu

        NSApp.mainMenu = main
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
