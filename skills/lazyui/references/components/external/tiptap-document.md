---
title: Tiptap Document
description: Open-source Word / Google Docs-style A4/Letter document editor with Zoom, Font Family/Size/Color, Document Settings, Headers & Footers, Split Preview, DOCX Import/Export, and PDF Print.
category: External
component: <x-lazy::tiptap-document>
---

# Tiptap Document

The **Tiptap Document** component (`<x-lazy::tiptap-document>`) provides a full-featured **Word / Google Docs–style document editor** built on **Tiptap v3**, **Mammoth** (`.docx` import), and **docx** (`.docx` export) — 100% open-source MIT without paid conversion services.

## Installation

```bash
php artisan lazy:component tiptap-document
```

Published files:
* `resources/views/lazy-components/tiptap-document/index.blade.php`
* `resources/js/lazy/components/tiptap-document.js`
* `resources/css/lazy/components/tiptap-document.css`

---

## Basic Usage

```blade
<x-lazy::tiptap-document
    name="document_html"
    filename="non-disclosure-agreement"
    page-format="A4"
    header-left="Non-disclosure agreement"
    header-right="LazyUI Docs"
    footer-left="LazyUI © 2026"
    footer-center="Confidential"
    footer-right="Page 1"
    upload-url="{{ route('docs.demo.tiptap.upload') }}"
>
    <h1>NON-DISCLOSURE AGREEMENT</h1>
    <p>Start writing your document here...</p>
</x-lazy::tiptap-document>
```

---

## Server-Side Sanitization (`LazyUI\Support\TiptapDocument`)

Always sanitize submitted document HTML on the server before storing it in your database:

```php
use LazyUI\Support\TiptapDocument;

$cleanHtml = TiptapDocument::sanitize($request->input('document_html'));
```

`TiptapDocument::sanitize()` allows safe document typography (`font-family`, `font-size`, `color`, `background-color`, `text-align`), headings (`h1`–`h4`), tables, lists, blockquotes, links, images, and page breaks (`<hr data-page-break="true">`), while stripping `<script>`, `<iframe>`, `on*` handlers, `javascript:` URLs, and unsafe CSS expressions.

---

## Props `<x-lazy::tiptap-document>`

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string \| null` | auto | Element ID (used with `window.LazyTiptapDocument`). |
| `name` | `string \| null` | `null` | Form input name for standard submission & Livewire `wire:model`. |
| `value` | `string \| null` | `null` | Initial HTML content (or pass HTML via default slot). |
| `filename` | `string` | `'document'` | Default file name used when downloading `.docx`. |
| `placeholder` | `string` | `'Start writing your document...'` | Placeholder shown in empty documents. |
| `pageFormat` | `string` | `'A4'` | Page size: `A4`, `Letter`, `Legal`, or `A5`. |
| `orientation` | `string` | `'portrait'` | `portrait` or `landscape`. |
| `margins` | `array` | `['top'=>2.54, 'right'=>2.54, 'bottom'=>2.54, 'left'=>2.54]` | Default page margins in centimeters. |
| `headerLeft` | `string` | `''` | Left header text displayed on paper and exported DOCX. |
| `headerRight` | `string` | `''` | Right header text displayed on paper and exported DOCX. |
| `footerLeft` | `string` | `''` | Left footer text. |
| `footerCenter` | `string` | `''` | Center footer text. |
| `footerRight` | `string` | `''` | Right footer text. |
| `uploadUrl` | `string \| null` | `null` | Optional backend `POST` endpoint URL for image uploads. |
| `imageMode` | `string \| null` | auto | `'both'`, `'upload'`, or `'url'`. |
| `maxImageSize` | `int` | `5` | Maximum upload file size in MB. |
| `uploadField` | `string` | `'image'` | Multipart field name sent to `uploadUrl`. |
| `height` | `string` | `'760px'` | Workspace container height. |
| `allowImportDocx` | `bool` | `true` | Enables importing `.docx` files via Mammoth. |
| `allowExportDocx` | `bool` | `true` | Enables exporting `.docx` files via `docx`. |
| `allowExportPdf` | `bool` | `true` | Enables print-ready PDF export. |
| `disabled` | `bool` | `false` | Disables editing. |
| `readonly` | `bool` | `false` | Renders document paper without toolbar or settings panel. |

---

## JavaScript API (`window.LazyTiptapDocument`)

Resolve the wrapper instance with `LazyTiptapDocument.get(id)`. Access the native Tiptap v3 Editor via `doc.editor`:

```js
const doc = LazyTiptapDocument.get('nda-editor');

if (doc) {
    doc.on('change', ({ html }) => console.log('Document updated:', html.length));

    // Read or update HTML
    const html = doc.getHTML();
    doc.setContent('<h1>Updated</h1>');

    // Programmatic export, print, or zoom
    doc.exportDocx('contract-2026');
    doc.printPdf();
    doc.setZoom(90);

    // Access native Tiptap v3 Editor
    doc.editor?.commands.focus('end');
}
```
