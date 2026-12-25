'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';

const BLOCK_HANDLE_CSS = `
.inkora-block-handle.drag-handle {
  position: fixed;
  display: flex;
  align-items: center;
  gap: 1px;
  width: auto !important;
  height: 26px !important;
  padding: 1px 2px;
  margin: 0;
  background-image: none !important;
  background-color: transparent;
  border-radius: 6px;
  z-index: 350;
  cursor: default;
  transform: translateX(-40px);
  user-select: none;
  font-family: inherit;
  opacity: 1;
  transition: opacity 0.15s;
}
.inkora-block-handle.drag-handle:hover { background-color: transparent; }
.inkora-block-handle.drag-handle.hide { opacity: 0; pointer-events: none; }
.inkora-block-handle .inkora-bh-btn.drag-handle {
  position: static !important;
  display: inline-flex; align-items: center; justify-content: center;
  width: 22px !important; height: 22px !important; min-width: 22px;
  padding: 0; border: none; border-radius: 5px;
  background-image: none !important; background-color: transparent;
  color: var(--rte-muted, #646a73);
  font-size: 16px; line-height: 1; cursor: pointer;
  opacity: 1;
}
.inkora-block-handle .inkora-bh-btn.drag-handle:hover {
  background-color: var(--rte-hover, rgba(31,35,41,.08));
  color: var(--rte-ink, #1f2329);
}
.inkora-block-handle .inkora-bh-grip.drag-handle {
  position: static !important;
  display: inline-flex; align-items: center; justify-content: center;
  width: 16px !important; height: 22px !important;
  background-image: none !important; background-color: transparent;
  border-radius: 4px; cursor: grab; color: var(--rte-muted, #646a73);
  font-size: 14px; opacity: 0.72; user-select: none; z-index: auto;
}
.inkora-block-handle .inkora-bh-grip.drag-handle:hover { opacity: 1; color: var(--rte-ink, #1f2329); }
.inkora-block-handle .inkora-bh-grip.drag-handle:active { cursor: grabbing; }
.inkora-block-handle .inkora-bh-menu.drag-handle {
  position: absolute !important; top: 28px !important; left: 0 !important;
  width: auto !important; height: auto !important;
  min-width: 200px; padding: 4px;
  background: var(--rte-bar, #fff) !important;
  background-image: none !important;
  border: 1px solid var(--rte-border, #dee0e3);
  border-radius: 8px;
  box-shadow: var(--rte-shadow, 0 8px 24px rgba(0,0,0,.12));
  display: flex; flex-direction: column; gap: 1px;
  z-index: 500; cursor: default; opacity: 1; transform: none;
}
.inkora-block-handle .inkora-bh-menu.drag-handle.flip-up {
  top: auto !important; bottom: 28px !important;
}
.inkora-bh-menu-title {
  font-size: 11px; color: var(--rte-muted, #646a73);
  padding: 5px 8px 3px; font-weight: 500;
}
.inkora-block-handle .inkora-bh-menu .inkora-bh-item.drag-handle {
  position: static !important;
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  width: 100% !important; height: auto !important; padding: 6px 8px;
  border: none; border-radius: 5px;
  background: transparent; background-image: none !important;
  color: var(--rte-ink, #1f2329);
  font: inherit; font-size: 13px; text-align: left; cursor: pointer;
  line-height: 1.4; opacity: 1;
}
.inkora-block-handle .inkora-bh-menu .inkora-bh-item.drag-handle:hover {
  background: var(--rte-hover, rgba(31,35,41,.08));
}
.inkora-bh-hint { font-size: 11px; color: var(--rte-muted, #646a73); }
.inkora-block-handle .inkora-bh-menu .inkora-bh-item.danger.drag-handle { color: #d93025; }
.inkora-bh-sep { height: 1px; background: var(--rte-border, #dee0e3); margin: 3px 4px; }
`;

const INSERT_OPTIONS = [
  { id: 'text', label: '文本', hint: '正文段落' },
  { id: 'h1', label: '一级标题', hint: 'H1' },
  { id: 'h2', label: '二级标题', hint: 'H2' },
  { id: 'h3', label: '三级标题', hint: 'H3' },
  { id: 'ul', label: '无序列表', hint: '项目符号' },
  { id: 'ol', label: '有序列表', hint: '编号' },
  { id: 'task', label: '待办列表', hint: '任务清单' },
  { id: 'quote', label: '引用', hint: '引用段落' },
  { id: 'code', label: '代码块', hint: '代码' },
  { id: 'hr', label: '分割线', hint: '水平线' },
  { id: 'table', label: '表格', hint: '3 × 3' },
];

function buildInsertNode(kind) {
  switch (kind) {
    case 'text': return { type: 'paragraph' };
    case 'h1': return { type: 'heading', attrs: { level: 1 } };
    case 'h2': return { type: 'heading', attrs: { level: 2 } };
    case 'h3': return { type: 'heading', attrs: { level: 3 } };
    case 'ul': return { type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph' }] }] };
    case 'ol': return { type: 'orderedList', content: [{ type: 'listItem', content: [{ type: 'paragraph' }] }] };
    case 'task': return { type: 'taskList', content: [{ type: 'taskItem', attrs: { checked: false }, content: [{ type: 'paragraph' }] }] };
    case 'quote': return { type: 'blockquote', content: [{ type: 'paragraph' }] };
    case 'code': return { type: 'codeBlock' };
    case 'hr': return { type: 'horizontalRule' };
    case 'table': {
      const headerRow = {
        type: 'tableRow',
        content: [0, 1, 2].map(() => ({ type: 'tableHeader', content: [{ type: 'paragraph' }] })),
      };
      const bodyRow = {
        type: 'tableRow',
        content: [0, 1, 2].map(() => ({ type: 'tableCell', content: [{ type: 'paragraph' }] })),
      };
      return { type: 'table', content: [headerRow, bodyRow, bodyRow] };
    }
    default: return null;
  }
}

export default function BlockHandle({ editor }) {
  const rootRef = useRef(null);
  const hoverElRef = useRef(null);
  const [menu, setMenu] = useState(null); // 'insert' | 'actions' | null
  const [menuInfo, setMenuInfo] = useState(null);
  const [menuUp, setMenuUp] = useState(false);

  // Track the top-level block under the pointer.
  useEffect(() => {
    if (!editor) return;
    const dom = editor.view.dom;
    const onMove = (e) => {
      let el = e.target instanceof Element ? e.target : null;
      while (el && el.parentElement !== dom) el = el.parentElement;
      if (el && el.parentElement === dom) hoverElRef.current = el;
    };
    dom.addEventListener('mousemove', onMove);
    return () => dom.removeEventListener('mousemove', onMove);
  }, [editor]);

  // Close the popup when clicking elsewhere or pressing Escape.
  useEffect(() => {
    if (!menu) return;
    const onDown = (e) => {
      if (rootRef.current && rootRef.current.contains(e.target)) return;
      setMenu(null);
      setMenuInfo(null);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setMenu(null);
        setMenuInfo(null);
      }
    };
    document.addEventListener('mousedown', onDown, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [menu]);

  const getBlockInfo = useCallback(() => {
    if (!editor) return null;
    const el = hoverElRef.current;
    if (!el || !el.isConnected) return null;
    const dom = editor.view.dom;
    const doc = editor.state.doc;
    const children = Array.from(dom.children).filter(
      (child) => !child.classList.contains('ProseMirror-gapcursor') && !child.classList.contains('ProseMirror-widget')
    );

    // ProseMirror renders one DOM element per top-level doc node, in order.
    if (children.length === doc.childCount) {
      const index = children.indexOf(el);
      if (index >= 0 && index < doc.childCount) {
        let start = 0;
        for (let i = 0; i < index; i += 1) start += doc.child(i).nodeSize;
        const node = doc.child(index);
        return { start, end: start + node.nodeSize, node };
      }
    }

    // Fallback: resolve from coordinates inside the hovered element.
    try {
      const rect = el.getBoundingClientRect();
      const coords = editor.view.posAtCoords({
        left: rect.left + Math.min(24, rect.width / 2),
        top: rect.top + Math.min(12, Math.max(2, rect.height / 2)),
      });
      if (coords) {
        const $pos = doc.resolve(coords.pos);
        if ($pos.depth >= 1) {
          return { start: $pos.before(1), end: $pos.after(1), node: $pos.node(1) };
        }
        if ($pos.nodeAfter) {
          const node = $pos.nodeAfter;
          return { start: coords.pos, end: coords.pos + node.nodeSize, node };
        }
        if ($pos.nodeBefore) {
          const node = $pos.nodeBefore;
          return { start: coords.pos - node.nodeSize, end: coords.pos, node };
        }
      }
    } catch {
      /* ignore */
    }
    return null;
  }, [editor]);

  const close = () => {
    setMenu(null);
    setMenuInfo(null);
  };

  const openMenu = (kind) => {
    if (menu === kind) {
      close();
      return;
    }
    const info = getBlockInfo();
    if (!info) return;
    const rect = rootRef.current?.getBoundingClientRect();
    setMenuUp(Boolean(rect && window.innerHeight - rect.top < 250));
    setMenuInfo(info);
    setMenu(kind);
  };

  const insertBlock = (kind) => {
    const node = buildInsertNode(kind);
    if (!editor || !menuInfo || !node) return close();
    editor.chain().focus().insertContentAt(menuInfo.end, node).run();
    close();
  };

  const convert = (kind) => {
    if (!editor || !menuInfo) return close();
    const pos = Math.min(menuInfo.start + 1, editor.state.doc.content.size);
    const chain = editor.chain().focus().setTextSelection(pos);
    if (kind === 'text') chain.setParagraph().run();
    else if (kind === 'h1') chain.setNode('heading', { level: 1 }).run();
    else if (kind === 'h2') chain.setNode('heading', { level: 2 }).run();
    else if (kind === 'h3') chain.setNode('heading', { level: 3 }).run();
    else if (kind === 'quote') chain.toggleBlockquote().run();
    else if (kind === 'code') chain.setCodeBlock().run();
    close();
  };

  const duplicate = () => {
    if (!editor || !menuInfo) return close();
    editor.chain().focus().insertContentAt(menuInfo.end, menuInfo.node.toJSON()).run();
    close();
  };

  const removeBlock = () => {
    if (!editor || !menuInfo) return close();
    editor.chain().focus().deleteRange({ from: menuInfo.start, to: menuInfo.end }).run();
    close();
  };

  const isTextblock = Boolean(menuInfo?.node?.isTextblock);
  const blockName = menuInfo?.node?.type?.name;

  return (
    <div ref={rootRef} className="drag-handle inkora-block-handle" onMouseLeave={close}>
      <style>{BLOCK_HANDLE_CSS}</style>
      <button
        type="button"
        className="drag-handle inkora-bh-btn"
        title="在下方插入"
        aria-label="在下方插入"
        onMouseDown={(e) => e.preventDefault()}
        onDragStart={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          openMenu('insert');
        }}
      >
        +
      </button>
      <span className="drag-handle inkora-bh-grip" title="按住拖动排序">⠿</span>
      <button
        type="button"
        className="drag-handle inkora-bh-btn"
        title="块操作"
        aria-label="块操作"
        onMouseDown={(e) => e.preventDefault()}
        onDragStart={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          openMenu('actions');
        }}
      >
        ⋯
      </button>

      {menu === 'insert' && (
        <div className={`drag-handle inkora-bh-menu${menuUp ? ' flip-up' : ''}`} onMouseDown={(e) => e.stopPropagation()} onDragStart={(e) => e.stopPropagation()}>
          <div className="inkora-bh-menu-title">在下方插入</div>
          {INSERT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className="drag-handle inkora-bh-item"
              onMouseDown={(e) => e.preventDefault()}
              onDragStart={(e) => e.stopPropagation()}
              onClick={() => insertBlock(opt.id)}
            >
              <span>{opt.label}</span>
              <span className="inkora-bh-hint">{opt.hint}</span>
            </button>
          ))}
        </div>
      )}

      {menu === 'actions' && (
        <div className={`drag-handle inkora-bh-menu${menuUp ? ' flip-up' : ''}`} onMouseDown={(e) => e.stopPropagation()} onDragStart={(e) => e.stopPropagation()}>
          <div className="inkora-bh-menu-title">块操作</div>
          {isTextblock && blockName !== 'codeBlock' && (
            <>
              <button type="button" className="drag-handle inkora-bh-item" onMouseDown={(e) => e.preventDefault()} onClick={() => convert('text')}>
                <span>转换为正文</span>
              </button>
              <button type="button" className="drag-handle inkora-bh-item" onMouseDown={(e) => e.preventDefault()} onClick={() => convert('h1')}>
                <span>转换为一级标题</span>
              </button>
              <button type="button" className="drag-handle inkora-bh-item" onMouseDown={(e) => e.preventDefault()} onClick={() => convert('h2')}>
                <span>转换为二级标题</span>
              </button>
              <button type="button" className="drag-handle inkora-bh-item" onMouseDown={(e) => e.preventDefault()} onClick={() => convert('h3')}>
                <span>转换为三级标题</span>
              </button>
              <button type="button" className="drag-handle inkora-bh-item" onMouseDown={(e) => e.preventDefault()} onClick={() => convert('quote')}>
                <span>转换为引用</span>
              </button>
              <div className="inkora-bh-sep" />
            </>
          )}
          <button type="button" className="drag-handle inkora-bh-item" onMouseDown={(e) => e.preventDefault()} onClick={duplicate}>
            <span>复制此块</span>
          </button>
          <button type="button" className="drag-handle inkora-bh-item danger" onMouseDown={(e) => e.preventDefault()} onClick={removeBlock}>
            <span>删除此块</span>
            <span className="inkora-bh-hint">Delete</span>
          </button>
        </div>
      )}
    </div>
  );
}
