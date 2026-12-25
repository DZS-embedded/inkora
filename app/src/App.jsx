import { useEffect, useRef, useState } from 'react';
import { InkoraEditor } from 'inkora';
import { THEMES, THEME_OPTIONS, THEME_GROUPS, resolveTheme } from './themes.js';
import { findHeadingIndex } from './headingAnchors.js';

const STORAGE_KEY = 'inkora.playground.doc.v1';
const THEME_KEY = 'inkora.playground.theme';
const FILE_NAME_KEY = 'inkora.playground.fileName';
const WIDTH_KEY = 'inkora.playground.width';
const OUTLINE_KEY = 'inkora.playground.outline';
const OUTLINE_WIDTH_KEY = 'inkora.playground.outlineWidth';
const NATIVE_MODE = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('native');
const MARKDOWN_RE = /\.(md|markdown|mdown|mkd)$/i;

const WIDTH_OPTIONS = [
  { id: 'narrow', label: '840 px', shell: 840, content: 680 },
  { id: 'standard', label: '1120 px', shell: 1120, content: 920 },
  { id: 'wide', label: '1440 px', shell: 1440, content: 1220 },
  { id: 'width1680', label: '1680 px', shell: 1680, content: 1460 },
  { id: 'width1920', label: '1920 px', shell: 1920, content: 1700 },
  { id: 'width2240', label: '2240 px', shell: 2240, content: 2020 },
  { id: 'width2560', label: '2560 px', shell: 2560, content: 2340 },
  { id: 'full', label: '自适应全宽', shell: null, content: null },
];

const INITIAL_CONTENT = {
  type: 'doc',
  content: [
    {
      type: 'heading',
      attrs: { level: 1 },
      content: [{ type: 'text', text: 'Inkora 文档' }],
    },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: '这是一个飞书风格的富文本工作台。输入 ' },
        { type: 'text', marks: [{ type: 'code' }], text: '/' },
        { type: 'text', text: ' 唤起插入菜单；选中文字会弹出悬浮工具栏；鼠标移到段落左侧，可用 ' },
        { type: 'text', marks: [{ type: 'bold' }], text: '+' },
        { type: 'text', text: ' 在下方插入内容、拖动排序或打开 ' },
        { type: 'text', marks: [{ type: 'bold' }], text: '⋯' },
        { type: 'text', text: ' 块菜单。' },
      ],
    },
    {
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: '飞书式操作' }],
    },
    {
      type: 'bulletList',
      content: [
        {
          type: 'listItem',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: '输入 / 插入标题、列表、待办、表格、高亮块、图片与公式' }] }],
        },
        {
          type: 'listItem',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: '悬停在块左侧：+ 插入、⠿ 拖拽排序、⋯ 转换 / 复制 / 删除' }] }],
        },
        {
          type: 'listItem',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: '选中文字：加粗、斜体、颜色、高亮、链接等气泡菜单' }] }],
        },
      ],
    },
    {
      type: 'callout',
      attrs: { emoji: '💡', color: 'blue' },
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: '右上角或 View → Theme 可切换数十种主题：开发者常用配色（VS Code / One Dark / Dracula / Tokyo Night / Catppuccin / Gruvbox / Solarized / Nord 等）以及浅色、深色和跟随系统；内容会自动保存在本机。' }],
        },
      ],
    },
    {
      type: 'table',
      content: [
        {
          type: 'tableRow',
          content: [
            { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: '操作' }] }] },
            { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: '方式' }] }] },
          ],
        },
        {
          type: 'tableRow',
          content: [
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '插入内容' }] }] },
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '输入 / ，或块左侧 +' }] }] },
          ],
        },
        {
          type: 'tableRow',
          content: [
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '调整顺序' }] }] },
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '拖动块左侧 ⠿' }] }] },
          ],
        },
        {
          type: 'tableRow',
          content: [
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '转换 / 复制 / 删除' }] }] },
            { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '块左侧 ⋯ 菜单' }] }] },
          ],
        },
      ],
    },
    {
      type: 'codeBlock',
      attrs: { language: 'js' },
      content: [
        {
          type: 'text',
          text: "import { InkoraEditor } from 'inkora';\n\nexport default function App() {\n  return <InkoraEditor initialContent={doc} onChange={console.log} />;\n}",
        },
      ],
    },
    {
      type: 'mathFormula',
      attrs: { latex: 'e = mc^2' },
    },
    {
      type: 'taskList',
      content: [
        {
          type: 'taskItem',
          attrs: { checked: true },
          content: [{ type: 'paragraph', content: [{ type: 'text', text: '试用中文 / 菜单插入内容' }] }],
        },
        {
          type: 'taskItem',
          attrs: { checked: false },
          content: [{ type: 'paragraph', content: [{ type: 'text', text: '切换主题并写一段自己的文档' }] }],
        },
      ],
    },
  ],
};

function readStoredDoc() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const doc = JSON.parse(raw);
    return doc && doc.type === 'doc' ? doc : null;
  } catch {
    return null;
  }
}

function readStoredTheme() {
  try {
    const raw = window.localStorage.getItem(THEME_KEY);
    if (!raw) return 'feishu';
    if (raw === 'light') return 'feishu';
    if (raw === 'dark') return 'dark';
    return THEME_OPTIONS.some((t) => t.id === raw) ? raw : 'feishu';
  } catch {
    return 'feishu';
  }
}

function readStoredFileName() {
  try {
    return window.localStorage.getItem(FILE_NAME_KEY) || '';
  } catch {
    return '';
  }
}

function readStoredWidth() {
  try {
    const raw = window.localStorage.getItem(WIDTH_KEY);
    return WIDTH_OPTIONS.some((o) => o.id === raw) ? raw : 'standard';
  } catch {
    return 'standard';
  }
}

function readStoredOutline() {
  try {
    const raw = window.localStorage.getItem(OUTLINE_KEY);
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
}

function readStoredOutlineWidth() {
  try {
    const raw = Number(window.localStorage.getItem(OUTLINE_WIDTH_KEY));
    if (Number.isFinite(raw) && raw >= 160) return Math.round(raw);
  } catch {
    /* storage unavailable — ignore */
  }
  return 220;
}

export default function App() {
  const [theme, setTheme] = useState(readStoredTheme);
  const [systemDark, setSystemDark] = useState(() => {
    try {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  });
  const [initialDoc, setInitialDoc] = useState(() => readStoredDoc() || INITIAL_CONTENT);
  const [editorKey, setEditorKey] = useState(0);
  const [savedAt, setSavedAt] = useState('');
  const [fileName, setFileName] = useState(readStoredFileName);
  const [widthMode, setWidthMode] = useState(readStoredWidth);
  const [outlineVisible, setOutlineVisible] = useState(readStoredOutline);
  const [outlineWidth, setOutlineWidth] = useState(readStoredOutlineWidth);
  const [headings, setHeadings] = useState([]);
  const [activeHeading, setActiveHeading] = useState(-1);
  const mdInputRef = useRef(null);
  const editorShellRef = useRef(null);

  const getHeadingElements = () => Array.from(
    editorShellRef.current?.querySelectorAll('.ProseMirror h1, .ProseMirror h2, .ProseMirror h3, .ProseMirror h4, .ProseMirror h5, .ProseMirror h6') || []
  ).filter((el) => el.textContent.trim());

  const resolvedId = resolveTheme(theme, systemDark);
  const resolved = THEMES[resolvedId];

  useEffect(() => {
    try {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = (event) => setSystemDark(event.matches);
      mq.addEventListener?.('change', handler);
      return () => mq.removeEventListener?.('change', handler);
    } catch {
      return undefined;
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* storage unavailable — ignore */
    }
  }, [theme]);

  useEffect(() => {
    document.title = fileName || 'Inkora 文档';
  }, [fileName]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WIDTH_KEY, widthMode);
    } catch {
      /* storage unavailable — ignore */
    }
  }, [widthMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(OUTLINE_KEY, outlineVisible ? '1' : '0');
    } catch {
      /* storage unavailable — ignore */
    }
  }, [outlineVisible]);

  useEffect(() => {
    try {
      window.localStorage.setItem(OUTLINE_WIDTH_KEY, String(outlineWidth));
    } catch {
      /* storage unavailable — ignore */
    }
  }, [outlineWidth]);

  useEffect(() => {
    try {
      window.webkit?.messageHandlers?.inkoraTheme?.postMessage({
        theme,
        resolved: resolvedId,
        dark: resolved.dark,
        outline: outlineVisible,
        width: widthMode,
      });
    } catch {
      /* native bridge unavailable — ignore */
    }
    document.documentElement.dataset.theme = resolvedId;
    document.documentElement.style.colorScheme = resolved.dark ? 'dark' : 'light';
  }, [theme, resolvedId, resolved.dark, outlineVisible, widthMode]);

  const handleSave = (json) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(json));
    } catch {
      /* storage unavailable — ignore */
    }
    setSavedAt(new Date().toLocaleTimeString());
  };

  const handleReset = () => {
    if (!window.confirm('确定恢复为示例内容吗？当前编辑内容将被覆盖。')) return;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(FILE_NAME_KEY);
    } catch {
      /* storage unavailable — ignore */
    }
    setInitialDoc(INITIAL_CONTENT);
    setEditorKey((k) => k + 1);
    setSavedAt('');
    setFileName('');
  };

  const applyTheme = (id) => {
    if (THEME_OPTIONS.some((t) => t.id === id)) setTheme(id);
  };

  const toggleDark = () => {
    setTheme((prev) => (resolveTheme(prev, systemDark) === 'dark' ? 'feishu' : 'dark'));
  };

  const applyMarkdownText = (text, name = '') => {
    const tryApply = (attempt = 0) => {
      const api = window.__inkoraMenu;
      const json = api?.parseMarkdown ? api.parseMarkdown(text) : null;
      if (!json || !json.type) {
        if (attempt < 80) {
          setTimeout(() => tryApply(attempt + 1), 100);
          return;
        }
        window.alert('Markdown 解析失败，或编辑器尚未准备好。');
        return;
      }
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* storage unavailable — ignore */
      }
      setInitialDoc(json);
      setEditorKey((k) => k + 1);
      setFileName(name);
      setSavedAt(`已导入 ${name || 'Markdown'}`);
      try {
        if (name) window.localStorage.setItem(FILE_NAME_KEY, name);
        else window.localStorage.removeItem(FILE_NAME_KEY);
      } catch {
        /* storage unavailable — ignore */
      }
    };
    tryApply();
  };

  const openMarkdownFile = async (file) => {
    if (!file) return;
    if (!MARKDOWN_RE.test(file.name) && file.type !== 'text/markdown') {
      window.alert('请选择 .md / .markdown 文件。');
      return;
    }
    try {
      const text = await file.text();
      applyMarkdownText(text, file.name);
    } catch (err) {
      window.alert(`读取文件失败：${err?.message || err}`);
    }
  };

  useEffect(() => {
    const onDragOver = (e) => {
      if (Array.from(e.dataTransfer?.types || []).includes('Files')) e.preventDefault();
    };
    const onDrop = (e) => {
      const file = e.dataTransfer?.files?.[0];
      if (!file) return;
      if (MARKDOWN_RE.test(file.name) || file.type === 'text/markdown') {
        e.preventDefault();
        openMarkdownFile(file);
      }
    };
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
    };
  }, []);

  useEffect(() => {
    const refresh = () => {
      const api = window.__inkoraMenu;
      if (!api?.getHeadings) return;
      const next = api.getHeadings() || [];
      setHeadings((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    refresh();
    const timer = setInterval(refresh, 600);
    window.addEventListener('inkora:doc-changed', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('inkora:doc-changed', refresh);
    };
  }, [editorKey]);

  useEffect(() => {
    const onScroll = () => {
      const scroller = editorShellRef.current?.querySelector('.rte-scroll-container');
      const els = getHeadingElements();
      if (!els.length) {
        setActiveHeading(-1);
        return;
      }
      const scrollerTop = scroller ? Math.max(scroller.getBoundingClientRect().top, 0) : 0;
      const threshold = scrollerTop + 90;
      let idx = -1;
      els.forEach((el, i) => {
        if (el.getBoundingClientRect().top <= threshold) idx = i;
      });
      setActiveHeading(idx);
    };
    document.addEventListener('scroll', onScroll, true);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
    return () => {
      document.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [editorKey, headings]);

  const jumpToHeading = (index) => {
    const target = getHeadingElements()[index];
    if (!target) return;
    setActiveHeading(index);
    window.__inkoraMenu?.goToHeading?.(index);
    const scroller = editorShellRef.current?.querySelector('.rte-scroll-container');
    requestAnimationFrame(() => {
      if (scroller && scroller.scrollHeight > scroller.clientHeight + 2) {
        const top = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 16;
        scroller.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      } else {
        const top = target.getBoundingClientRect().top + window.scrollY - 24;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }
    });
  };

  const handleEditorClickCapture = (event) => {
    const link = event.target.closest?.('.ProseMirror a[href]');
    if (!link || !event.currentTarget.contains(link)) return;
    const href = link.getAttribute('href');
    if (!href?.startsWith('#')) return;
    // ProseMirror starts link handling on mousedown, before the DOM click event.
    event.preventDefault();
    event.stopPropagation();
    if (event.type === 'mousedown') return;
    const currentHeadings = window.__inkoraMenu?.getHeadings?.()
      || getHeadingElements().map((el) => ({ text: el.textContent }));
    const index = findHeadingIndex(href, currentHeadings);
    if (index !== -1) jumpToHeading(index);
  };

  const startOutlineResize = (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    event.preventDefault();
    const startX = event.clientX;
    const outline = event.currentTarget.parentElement;
    const workspace = outline.parentElement;
    const startWidth = outline.getBoundingClientRect().width;
    const onMove = (ev) => {
      // Reserve 320px for the document and the existing 16px gap.
      const maxWidth = Math.max(160, workspace.clientWidth - 336);
      const next = Math.min(maxWidth, Math.max(160, Math.round(startWidth + ev.clientX - startX)));
      setOutlineWidth(next);
    };
    const onUp = () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const resetOutlineWidth = () => setOutlineWidth(220);

  useEffect(() => {
    if (!NATIVE_MODE) return;
    window.__inkoraDemo = {
      reset: handleReset,
      setTheme: applyTheme,
      toggleDark,
      openMarkdown: () => mdInputRef.current?.click(),
      openMarkdownText: (text, name) => applyMarkdownText(text, name || ''),
      toggleOutline: () => setOutlineVisible((v) => !v),
      setOutline: (value) => setOutlineVisible(Boolean(value)),
      setWidth: (mode) => {
        if (WIDTH_OPTIONS.some((o) => o.id === mode)) setWidthMode(mode);
      },
    };
    return () => {
      if (window.__inkoraDemo) delete window.__inkoraDemo;
    };
  }, [systemDark]);

  const themeLabel = THEME_OPTIONS.find((t) => t.id === theme)?.label || '飞书浅色';
  const widthOption = WIDTH_OPTIONS.find((o) => o.id === widthMode) || WIDTH_OPTIONS[1];
  const shellCss = widthOption.shell ? `${widthOption.shell}px` : '100%';
  const contentCss = widthOption.content ? `${widthOption.content}px` : '100%';
  const workspaceMax = widthMode === 'full' ? '100%' : outlineVisible ? `calc(${shellCss} + ${outlineWidth + 16}px)` : shellCss;

  return (
    <div
      className={`page ${resolved.dark ? 'dark' : 'light'}${NATIVE_MODE ? ' native' : ''}`}
      data-theme={resolvedId}
      style={{
        '--page-bg': resolved.pageBg,
        '--page-ink': resolved.pageInk,
        '--page-muted': resolved.pageMuted,
        '--page-border': resolved.pageBorder,
        '--page-accent': resolved.vars['--rte-accent'],
        '--page-accent-soft': resolved.vars['--rte-accent-soft'],
        '--doc-shell-width': shellCss,
        '--doc-content-width': contentCss,
        '--workspace-max-width': workspaceMax,
        '--outline-width': `${outlineWidth}px`,
      }}
    >
      {!NATIVE_MODE && (
        <header className="page-header">
          <div>
            <h1>Inkora 文档</h1>
            <p>{fileName ? `当前文档：${fileName} · 内容自动保存在本机` : '飞书风格工作台 · 内容自动保存在本机'}</p>
          </div>
          <div className="header-actions">
            <button type="button" className="ghost-btn" onClick={() => mdInputRef.current?.click()}>
              📂 打开 .md
            </button>
            <button
              type="button"
              className={`ghost-btn${outlineVisible ? ' is-on' : ''}`}
              onClick={() => setOutlineVisible((v) => !v)}
              title="显示或隐藏左侧目录"
            >
              📑 目录
            </button>
            <label className="theme-picker" title="页面宽度">
              <span aria-hidden="true">📏</span>
              <select value={widthMode} onChange={(e) => setWidthMode(e.target.value)} aria-label="页面宽度">
                {WIDTH_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>{opt.label}</option>
                ))}
              </select>
            </label>
            <label className="theme-picker" title="切换主题">
              <span aria-hidden="true">🎨</span>
              <select value={theme} onChange={(e) => setTheme(e.target.value)} aria-label="主题">
                {THEME_GROUPS.map((group) => (
                  <optgroup key={group.id} label={group.label}>
                    {THEME_OPTIONS.filter((opt) => opt.group === group.id).map((opt) => (
                      <option key={opt.id} value={opt.id}>{opt.label}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <button type="button" className="ghost-btn" onClick={handleReset}>
              ↺ 恢复示例
            </button>
          </div>
        </header>
      )}

      <div className={`workspace${outlineVisible ? '' : ' no-outline'}`}>
        {outlineVisible && (
          <div className="outline-wrap">
            <aside className="outline-panel" aria-label="文档目录">
              <div className="outline-head">
                <span className="outline-title">目录</span>
                <button
                  type="button"
                  className="outline-collapse"
                  title="收起目录（⌥⌘O）"
                  onClick={() => setOutlineVisible(false)}
                >
                  «
                </button>
              </div>
              {headings.length === 0 ? (
                <div className="outline-empty">
                  暂无章节
                  <br />
                  <span>添加标题后会自动显示在这里</span>
                </div>
              ) : (
                <nav className="outline-list">
                  {headings.map((h, i) => (
                    <button
                      key={`${h.level}-${i}-${h.text}`}
                      type="button"
                      className={`outline-item level-${Math.min(h.level, 4)}${activeHeading === i ? ' active' : ''}`}
                      title={h.text}
                      onClick={() => jumpToHeading(i)}
                    >
                      {h.text}
                    </button>
                  ))}
                </nav>
              )}
            </aside>
            <div
              className="outline-resizer"
              role="separator"
              aria-orientation="vertical"
              aria-label="调整目录宽度"
              title="拖动调整目录宽度，双击恢复默认"
              onMouseDown={startOutlineResize}
              onDoubleClick={resetOutlineWidth}
            />
          </div>
        )}
        {!outlineVisible && (
          <button
            type="button"
            className="outline-reopen"
            title="展开目录（⌥⌘O）"
            onClick={() => setOutlineVisible(true)}
          >
            <span aria-hidden="true">☰</span>
            <span>目录</span>
          </button>
        )}

        <main className="editor-shell" ref={editorShellRef} onMouseDownCapture={handleEditorClickCapture} onClickCapture={handleEditorClickCapture}>
          <InkoraEditor
            key={editorKey}
            initialContent={initialDoc}
            theme={resolved.dark ? 'dark' : 'light'}
            themeVars={resolved.vars}
            minHeight={560}
            hideMenuBar={NATIVE_MODE}
            placeholder="输入正文，或键入 / 插入内容…"
            onSave={handleSave}
            onToggleTheme={toggleDark}
          />
        </main>
      </div>

      <input
        ref={mdInputRef}
        type="file"
        accept=".md,.markdown,.mdown,.mkd,text/markdown"
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) openMarkdownFile(file);
          e.target.value = '';
        }}
      />

      <footer className="page-footer">
        <span>自动保存：{savedAt ? (savedAt.startsWith('已导入') ? savedAt : `已保存到本机（${savedAt}）`) : '修改内容后停止输入 1 秒自动保存'}</span>
        <span>{fileName ? `${fileName} · ` : ''}主题：{themeLabel}{theme === 'auto' ? `（当前 ${THEME_OPTIONS.find((t) => t.id === resolvedId)?.label || resolvedId}）` : ''} · Inkora</span>
      </footer>
    </div>
  );
}
