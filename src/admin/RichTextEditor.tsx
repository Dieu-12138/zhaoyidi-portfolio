import { useEffect, useRef } from 'react';
import { sanitizeRichHtml } from '../lib/sanitize';

interface Props {
  value: string;
  onChange: (html: string) => void;
  label?: string;
  minHeight?: number;
}

export default function RichTextEditor({ value, onChange, label = '富文本内容', minHeight = 140 }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (document.activeElement === el) return;
    const next = value || '';
    if (el.innerHTML !== next) el.innerHTML = next;
  }, [value]);

  const emit = () => {
    const el = ref.current;
    if (el) onChange(sanitizeRichHtml(el.innerHTML));
  };

  const command = (name: string, argument?: string) => {
    ref.current?.focus();
    document.execCommand('styleWithCSS', false, 'false');
    document.execCommand(name, false, argument);
    emit();
  };

  const addLink = () => {
    const href = window.prompt('链接地址（https:// 或站内 / 路径）', 'https://');
    if (!href || href === 'https://') return;
    command('createLink', href);
  };

  const toolbarButtons: { label: string; title: string; run: () => void }[] = [
    { label: '正文', title: '段落', run: () => command('formatBlock', 'p') },
    { label: 'H3', title: '小标题', run: () => command('formatBlock', 'h3') },
    { label: 'B', title: '加粗', run: () => command('bold') },
    { label: 'I', title: '斜体', run: () => command('italic') },
    { label: '•', title: '无序列表', run: () => command('insertUnorderedList') },
    { label: '1.', title: '有序列表', run: () => command('insertOrderedList') },
    { label: '❝', title: '引用', run: () => command('formatBlock', 'blockquote') },
    { label: '↗', title: '链接', run: addLink },
  ];

  return (
    <div className="adm-richtext">
      <div className="adm-richtext-toolbar" role="toolbar" aria-label="文字格式">
        {toolbarButtons.map((button) => (
          <button
            key={button.title}
            type="button"
            title={button.title}
            aria-label={button.title}
            onMouseDown={(event) => {
              event.preventDefault();
              button.run();
            }}
          >
            {button.label}
          </button>
        ))}
        <span className="adm-richtext-note">粘贴内容会转为纯文本；仅保留简单格式</span>
      </div>
      <div
        ref={ref}
        className="adm-richtext-area"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={label}
        style={{ minHeight }}
        onInput={emit}
        onBlur={emit}
        onPaste={(event) => {
          event.preventDefault();
          const text = event.clipboardData.getData('text/plain');
          document.execCommand('insertText', false, text);
          emit();
        }}
      />
    </div>
  );
}
