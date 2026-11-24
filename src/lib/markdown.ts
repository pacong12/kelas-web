import DOMPurify from 'dompurify';
import { marked } from 'marked';

/** Admin-authored markdown → sanitized HTML (sanitized even though the author is an admin). */
export function markdown(text: string) {
	const html = marked.parse(text, { async: false, gfm: true, breaks: true });
	return DOMPurify.sanitize(html);
}

/** One paragraph of inline markdown (`code`, **bold**, links) → sanitized HTML, without a <p> wrapper. */
export function inlineMarkdown(text: string) {
	return DOMPurify.sanitize(marked.parseInline(text, { async: false, gfm: true }));
}
