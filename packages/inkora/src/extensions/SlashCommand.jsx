import { Extension } from '@tiptap/core';
import Suggestion from '@tiptap/suggestion';
import { ReactRenderer } from '@tiptap/react';
import tippy from 'tippy.js';
import React from 'react';
import {
  TypeIcon,
  BulletListIcon,
  OrderedListIcon,
  TaskListIcon,
  QuoteIcon,
  CodeBlockIcon,
  TableIcon,
  CalloutIcon,
  HrIcon,
  ImageIcon,
  VideoIcon,
} from '../components/Icons.jsx';

// ─── Command list ──────────────────────────────────────────────────────────────
// Commands that need a modal / file picker run through the editor chain first,
// then emit `inkora:action`; Toolbar listens for it and opens the matching UI.

const HeadingGlyph = ({ level }) => (
  <span style={{ fontSize: 11, fontWeight: 700 }}>{`H${level}`}</span>
);

const MathGlyph = () => (
  <span style={{ fontSize: 15, fontWeight: 600, fontFamily: 'Georgia, serif' }}>∑</span>
);

const SLASH_ITEMS = [
  {
    title: '文本',
    description: '正文段落',
    keywords: ['文本', '正文', '段落', 'text', 'paragraph', 'p'],
    icon: TypeIcon,
    command: ({ editor, range }) => editor.chain().focus().deleteRange(range).setParagraph().run(),
  },
  {
    title: '一级标题',
    description: '大标题 / 文档标题',
    keywords: ['一级标题', '标题1', '大标题', '标题', 'h1', 'heading', 'title'],
    icon: () => <HeadingGlyph level={1} />,
    command: ({ editor, range }) => editor.chain().focus().deleteRange(range).setNode('heading', { level: 1 }).run(),
  },
  {
    title: '二级标题',
    description: '中号章节标题',
    keywords: ['二级标题', '标题2', '中标题', '标题', 'h2', 'heading', 'subtitle'],
    icon: () => <HeadingGlyph level={2} />,
    command: ({ editor, range }) => editor.chain().focus().deleteRange(range).setNode('heading', { level: 2 }).run(),
  },
  {
    title: '三级标题',
    description: '小号章节标题',
    keywords: ['三级标题', '标题3', '小标题', '标题', 'h3', 'heading'],
    icon: () => <HeadingGlyph level={3} />,
    command: ({ editor, range }) => editor.chain().focus().deleteRange(range).setNode('heading', { level: 3 }).run(),
  },
  {
    title: '无序列表',
    description: '项目符号列表',
    keywords: ['无序列表', '列表', '项目符号', 'ul', 'bullet', 'list'],
    icon: BulletListIcon,
    command: ({ editor, range }) => editor.chain().focus().deleteRange(range).toggleBulletList().run(),
  },
  {
    title: '有序列表',
    description: '带编号的列表',
    keywords: ['有序列表', '编号列表', '列表', 'ol', 'ordered', 'numbered', 'list'],
    icon: OrderedListIcon,
    command: ({ editor, range }) => editor.chain().focus().deleteRange(range).toggleOrderedList().run(),
  },
  {
    title: '待办列表',
    description: '可勾选的任务清单',
    keywords: ['待办', '待办列表', '任务', '任务列表', 'todo', 'checkbox', 'task', 'check'],
    icon: TaskListIcon,
    command: ({ editor, range }) => editor.chain().focus().deleteRange(range).toggleTaskList().run(),
  },
  {
    title: '引用',
    description: '引用段落',
    keywords: ['引用', '引用段落', 'blockquote', 'quote', 'citation'],
    icon: QuoteIcon,
    command: ({ editor, range }) => editor.chain().focus().deleteRange(range).toggleBlockquote().run(),
  },
  {
    title: '代码块',
    description: '带语法高亮的代码',
    keywords: ['代码', '代码块', 'code', 'codeblock', 'pre', 'snippet'],
    icon: CodeBlockIcon,
    command: ({ editor, range }) => editor.chain().focus().deleteRange(range).toggleCodeBlock().run(),
  },
  {
    title: '表格',
    description: '插入 3 × 3 表格',
    keywords: ['表格', 'table', 'grid', 'rows', 'columns'],
    icon: TableIcon,
    command: ({ editor, range }) => editor.chain().focus().deleteRange(range).insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
  },
  {
    title: '高亮块',
    description: '带颜色和图标的提示块',
    keywords: ['高亮块', '提示', '标注', 'callout', 'note', 'info', 'banner'],
    icon: CalloutIcon,
    command: ({ editor, range }) => editor.chain().focus().deleteRange(range).setCallout().run(),
  },
  {
    title: '分割线',
    description: '水平分隔线',
    keywords: ['分割线', '分隔线', '横线', 'hr', 'divider', 'horizontal rule', 'separator'],
    icon: HrIcon,
    command: ({ editor, range }) => editor.chain().focus().deleteRange(range).setHorizontalRule().run(),
  },
  {
    title: '图片',
    description: '上传本地图片',
    keywords: ['图片', '图像', '照片', '上传', 'image', 'img', 'picture'],
    icon: ImageIcon,
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).run();
      window.dispatchEvent(new CustomEvent('inkora:action', { detail: 'image' }));
    },
  },
  {
    title: '图片链接',
    description: '通过 URL 插入图片',
    keywords: ['图片链接', '图片', 'url', 'image url', 'image'],
    icon: ImageIcon,
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).run();
      window.dispatchEvent(new CustomEvent('inkora:action', { detail: 'image_url' }));
    },
  },
  {
    title: '视频',
    description: '上传本地视频',
    keywords: ['视频', 'video', '上传'],
    icon: VideoIcon,
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).run();
      window.dispatchEvent(new CustomEvent('inkora:action', { detail: 'video' }));
    },
  },
  {
    title: '公式',
    description: 'LaTeX 数学公式',
    keywords: ['公式', '数学', '数学公式', 'math', 'latex', 'katex'],
    icon: MathGlyph,
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).run();
      window.dispatchEvent(new CustomEvent('inkora:action', { detail: 'math' }));
    },
  },
];

const getSlashItems = ({ query }) => {
  const q = query.toLowerCase().trim();
  if (!q) return SLASH_ITEMS;
  return SLASH_ITEMS.filter(item =>
    item.title.toLowerCase().includes(q) || item.keywords.some(k => k.includes(q))
  );
};

// ─── Dropdown UI ───────────────────────────────────────────────────────────────

const SlashList = React.forwardRef((props, ref) => {
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const containerRef = React.useRef(null);

  React.useEffect(() => setSelectedIndex(0), [props.items]);

  React.useEffect(() => {
    if (!containerRef.current) return;
    const activeItem = containerRef.current.querySelector('.rte-slash-item.active');
    if (activeItem) {
      activeItem.scrollIntoView({
        block: 'nearest',
        behavior: 'auto'
      });
    }
  }, [selectedIndex]);

  const selectItem = (index) => {
    const item = props.items[index];
    if (item) props.command(item);
  };

  React.useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }) => {
      if (event.key === 'ArrowUp') {
        setSelectedIndex((selectedIndex + props.items.length - 1) % props.items.length);
        return true;
      }
      if (event.key === 'ArrowDown') {
        setSelectedIndex((selectedIndex + 1) % props.items.length);
        return true;
      }
      if (event.key === 'Enter') {
        selectItem(selectedIndex);
        return true;
      }
      return false;
    },
  }), [selectedIndex, props.items]);

  if (!props.items.length) {
    return (
      <div className="rte-slash-menu">
        <div className="rte-slash-empty">没有找到匹配的块</div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="rte-slash-menu">
      {props.items.map((item, index) => {
        const Icon = item.icon;
        return (
          <button
            key={item.title}
            type="button"
            className={`rte-slash-item${index === selectedIndex ? ' active' : ''}`}
            onMouseEnter={() => setSelectedIndex(index)}
            onClick={() => selectItem(index)}
          >
            <span className="rte-slash-icon"><Icon /></span>
            <span className="rte-slash-text">
              <span className="rte-slash-title">{item.title}</span>
              <span className="rte-slash-desc">{item.description}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
});

SlashList.displayName = 'SlashList';

// ─── Extension ─────────────────────────────────────────────────────────────────

export const SlashCommand = Extension.create({
  name: 'slashCommand',

  addOptions() {
    return {
      suggestion: {
        char: '/',
        allowSpaces: false,
        startOfLine: false,
        // Disable inside code blocks — a literal '/' there shouldn't open the menu.
        allow: ({ state, range }) => {
          const $from = state.doc.resolve(range.from);
          return $from.parent.type.name !== 'codeBlock';
        },
        items: getSlashItems,
        command: ({ editor, range, props }) => {
          props.command({ editor, range });
        },
        render: () => {
          let component;
          let popup;

          // Append inside the editor wrapper (not document.body) so the popup
          // inherits the --rte-* theme variables, matching BubbleMenu's approach.
          const getEditorEl = (editor) =>
            editor?.options?.element?.closest?.('.inkora-editor') ?? document.body;

          return {
            onStart: props => {
              component = new ReactRenderer(SlashList, {
                props,
                editor: props.editor,
              });

              if (!props.clientRect) return;

              popup = tippy('body', {
                getReferenceClientRect: props.clientRect,
                appendTo: () => getEditorEl(props.editor),
                content: component.element,
                showOnCreate: true,
                interactive: true,
                trigger: 'manual',
                placement: 'bottom-start',
              });
            },

            onUpdate(props) {
              component.updateProps(props);
              if (!props.clientRect) return;
              popup[0].setProps({ getReferenceClientRect: props.clientRect });
            },

            onKeyDown(props) {
              if (props.event.key === 'Escape') {
                popup[0].hide();
                return true;
              }
              return component.ref?.onKeyDown(props);
            },

            onExit() {
              popup[0].destroy();
              component.destroy();
            },
          };
        },
      },
    };
  },

  addProseMirrorPlugins() {
    return [
      Suggestion({
        editor: this.editor,
        ...this.options.suggestion,
      }),
    ];
  },
});
