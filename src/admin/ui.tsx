import { useEffect, useState } from 'react';
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

export function Field({
  label,
  hint,
  children,
  full = false,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  full?: boolean;
}) {
  return (
    <label className={`adm-field${full ? ' adm-field-full' : ''}`}>
      <span className="adm-field-label">{label}</span>
      {children}
      {hint && <span className="adm-field-hint">{hint}</span>}
    </label>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const { className = '', type = 'text', ...rest } = props;
  return <input {...rest} type={type} className={`adm-input ${className}`} />;
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { className = '', ...rest } = props;
  return <textarea {...rest} className={`adm-input adm-textarea ${className}`} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  const { className = '', children, ...rest } = props;
  return <select {...rest} className={`adm-input adm-select ${className}`}>{children}</select>;
}

export function Button({
  variant = 'ghost',
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' | 'soft' }) {
  return <button type="button" {...rest} className={`adm-button adm-button-${variant} ${className}`} />;
}

export function MiniButton({
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...rest} className={`adm-mini-button ${className}`} />;
}

export function AdminSection({
  title,
  eyebrow,
  defaultOpen = true,
  children,
  aside,
}: {
  title: string;
  eyebrow?: string;
  defaultOpen?: boolean;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <details className="adm-section" open={defaultOpen}>
      <summary className="adm-section-summary">
        <span>
          {eyebrow && <span className="adm-section-eyebrow">{eyebrow}</span>}
          <strong>{title}</strong>
        </span>
        <span className="adm-section-chevron" aria-hidden="true">⌄</span>
      </summary>
      <div className="adm-section-body">
        {aside && <div className="adm-section-aside">{aside}</div>}
        {children}
      </div>
    </details>
  );
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return <div className="adm-empty-note">{children}</div>;
}

export function Pill({ tone = 'neutral', children }: { tone?: 'neutral' | 'rose' | 'green' | 'red'; children: ReactNode }) {
  return <span className={`adm-pill adm-pill-${tone}`}>{children}</span>;
}

export function ListTextInput({
  value,
  onChange,
  placeholder,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}) {
  const [text, setText] = useState(value.join('，'));
  useEffect(() => {
    setText(value.join('，'));
  }, [value]);
  const commit = () => {
    const next = text.split(/[,，\n]/).map((item) => item.trim()).filter(Boolean);
    onChange(next);
    setText(next.join('，'));
  };
  return (
    <TextInput
      value={text}
      placeholder={placeholder}
      onChange={(event) => setText(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          commit();
          (event.currentTarget as HTMLInputElement).blur();
        }
      }}
    />
  );
}
