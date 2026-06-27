import { marked } from 'marked';
import { useMemo } from 'react';

marked.setOptions({ async: false });

export default function MarkdownViewer({ content }: { content: string }) {
  const html = useMemo(() => marked(content) as string, [content]);
  return (
    <div
      className="prose max-w-none text-sm leading-relaxed"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
