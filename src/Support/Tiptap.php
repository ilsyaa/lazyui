<?php

namespace LazyUI\Support;

use DOMDocument;
use DOMElement;
use DOMNode;

class Tiptap
{
    /**
     * All supported LazyUI Tiptap toolbar & extension keys.
     *
     * @var list<string>
     */
    public const array ALL_TOOLS = [
        'undo',
        'redo',
        'heading',
        'bulletList',
        'orderedList',
        'taskList',
        'blockquote',
        'codeBlock',
        'bold',
        'italic',
        'strike',
        'code',
        'underline',
        'highlight',
        'link',
        'superscript',
        'subscript',
        'align',
        'image',
        'table',
        'horizontalRule',
        'clearFormat',
        'search',
        'fullscreen',
    ];

    /**
     * Built-in toolbar presets.
     *
     * @var array<string, list<string>>
     */
    public const array PRESETS = [
        'minimal' => [
            'undo',
            'redo',
            'bold',
            'italic',
            'underline',
            'strike',
            'link',
            'bulletList',
            'orderedList',
        ],
        'standard' => [
            'undo',
            'redo',
            'heading',
            'bulletList',
            'orderedList',
            'taskList',
            'blockquote',
            'codeBlock',
            'bold',
            'italic',
            'strike',
            'code',
            'underline',
            'highlight',
            'link',
            'superscript',
            'subscript',
            'align',
            'image',
            'search',
            'fullscreen',
        ],
        'full' => self::ALL_TOOLS,
    ];

    /**
     * Elements whose entire subtree must be dropped immediately.
     *
     * @var list<string>
     */
    private const array DROP_SUBTREE_TAGS = [
        'script',
        'style',
        'iframe',
        'object',
        'embed',
        'applet',
        'form',
        'button',
        'textarea',
        'select',
        'svg',
        'math',
        'template',
        'noscript',
        'meta',
        'link',
        'base',
    ];

    /**
     * Resolve the final ordered list of enabled tools from preset, explicit allowlist, and exclusions.
     *
     * @param  list<string>|null  $tools
     * @param  list<string>  $exclude
     * @return list<string>
     */
    public static function resolveTools(string $preset = 'standard', ?array $tools = null, array $exclude = []): array
    {
        $base = $tools !== null
            ? array_values(array_intersect($tools, self::ALL_TOOLS))
            : (self::PRESETS[$preset] ?? self::PRESETS['standard']);

        if ($exclude !== []) {
            $base = array_values(array_diff($base, $exclude));
        }

        return array_values(array_unique($base));
    }

    /**
     * Sanitize HTML produced by Tiptap using a strict server-side allowlist derived from the enabled tools.
     *
     * @param  list<string>|null  $tools
     * @param  list<string>  $exclude
     */
    public static function sanitize(?string $html, string $preset = 'standard', ?array $tools = null, array $exclude = []): string
    {
        if ($html === null || trim($html) === '') {
            return '';
        }

        $enabled = self::resolveTools($preset, $tools, $exclude);
        $allowedTags = self::buildAllowedTags($enabled);
        $allowAlign = in_array('align', $enabled, true);

        $dom = new DOMDocument('1.0', 'UTF-8');
        $previousLibxml = libxml_use_internal_errors(true);

        $wrapped = '<?xml encoding="UTF-8"><div data-lazy-tiptap-root>'.$html.'</div>';
        $dom->loadHTML($wrapped, LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD | LIBXML_NOERROR | LIBXML_NOWARNING);

        libxml_clear_errors();
        libxml_use_internal_errors($previousLibxml);

        foreach (iterator_to_array($dom->childNodes) as $child) {
            if ($child->nodeType === XML_PI_NODE) {
                $dom->removeChild($child);
            }
        }

        $root = $dom->documentElement;

        if (! $root instanceof DOMElement) {
            return '';
        }

        self::sanitizeChildren($root, $allowedTags, $allowAlign);

        $output = '';
        foreach ($root->childNodes as $child) {
            $output .= $dom->saveHTML($child);
        }

        return trim($output);
    }

    /**
     * Build the allowed tag => allowed attributes map from enabled tools.
     *
     * @param  list<string>  $enabled
     * @return array<string, list<string>>
     */
    private static function buildAllowedTags(array $enabled): array
    {
        $has = static fn (string $tool): bool => in_array($tool, $enabled, true);

        $tags = [
            'p' => [],
            'br' => [],
            'div' => [],
            'span' => [],
        ];

        if ($has('heading')) {
            $tags['h1'] = [];
            $tags['h2'] = [];
            $tags['h3'] = [];
            $tags['h4'] = [];
        }

        if ($has('bold')) {
            $tags['strong'] = [];
            $tags['b'] = [];
        }

        if ($has('italic')) {
            $tags['em'] = [];
            $tags['i'] = [];
        }

        if ($has('underline')) {
            $tags['u'] = [];
        }

        if ($has('strike')) {
            $tags['s'] = [];
            $tags['del'] = [];
        }

        if ($has('highlight')) {
            $tags['mark'] = ['data-color'];
        }

        if ($has('subscript')) {
            $tags['sub'] = [];
        }

        if ($has('superscript')) {
            $tags['sup'] = [];
        }

        if ($has('code')) {
            $tags['code'] = [];
        }

        if ($has('codeBlock')) {
            $tags['pre'] = [];
            $tags['code'] = [];
        }

        if ($has('blockquote')) {
            $tags['blockquote'] = [];
        }

        if ($has('bulletList')) {
            $tags['ul'] = [];
            $tags['li'] = [];
        }

        if ($has('orderedList')) {
            $tags['ol'] = ['start'];
            $tags['li'] = [];
        }

        if ($has('taskList')) {
            $tags['ul'] = array_values(array_unique([...($tags['ul'] ?? []), 'data-type']));
            $tags['li'] = array_values(array_unique([...($tags['li'] ?? []), 'data-type', 'data-checked']));
            $tags['label'] = [];
            $tags['input'] = ['type', 'checked', 'disabled'];
        }

        if ($has('link')) {
            $tags['a'] = ['href', 'target', 'rel'];
        }

        if ($has('image')) {
            $tags['img'] = ['src', 'alt', 'title'];
        }

        if ($has('table')) {
            $tags['table'] = [];
            $tags['thead'] = [];
            $tags['tbody'] = [];
            $tags['tfoot'] = [];
            $tags['tr'] = [];
            $tags['th'] = ['colspan', 'rowspan'];
            $tags['td'] = ['colspan', 'rowspan'];
            $tags['colgroup'] = [];
            $tags['col'] = [];
        }

        if ($has('horizontalRule')) {
            $tags['hr'] = [];
        }

        return $tags;
    }

    /**
     * Recursively sanitize all child nodes of a parent element.
     *
     * @param  array<string, list<string>>  $allowedTags
     */
    private static function sanitizeChildren(DOMNode $parent, array $allowedTags, bool $allowAlign): void
    {
        $children = iterator_to_array($parent->childNodes);

        foreach ($children as $node) {
            if ($node->nodeType === XML_COMMENT_NODE) {
                $parent->removeChild($node);

                continue;
            }

            if (! $node instanceof DOMElement) {
                continue;
            }

            $tag = strtolower($node->tagName);

            if (in_array($tag, self::DROP_SUBTREE_TAGS, true)) {
                $parent->removeChild($node);

                continue;
            }

            self::sanitizeChildren($node, $allowedTags, $allowAlign);

            if (! array_key_exists($tag, $allowedTags)) {
                while ($node->firstChild !== null) {
                    $parent->insertBefore($node->firstChild, $node);
                }
                $parent->removeChild($node);

                continue;
            }

            self::sanitizeAttributes($node, $tag, $allowedTags[$tag], $allowAlign);
        }
    }

    /**
     * Strip disallowed or unsafe attributes from an allowed DOM element.
     *
     * @param  list<string>  $allowedAttrs
     */
    private static function sanitizeAttributes(DOMElement $node, string $tag, array $allowedAttrs, bool $allowAlign): void
    {
        $alignableTags = ['p', 'h1', 'h2', 'h3', 'h4', 'img'];
        $attrs = iterator_to_array($node->attributes ?? []);

        foreach ($attrs as $attr) {
            $name = strtolower($attr->name);
            $value = trim($attr->value);

            if ($name === 'style' && $allowAlign && in_array($tag, $alignableTags, true)) {
                if (preg_match('/^text-align\s*:\s*(left|center|right|justify)\s*;?$/i', $value, $matches)) {
                    $node->setAttribute('style', 'text-align: '.strtolower($matches[1]));
                } else {
                    $node->removeAttribute($attr->name);
                }

                continue;
            }

            if ($tag === 'mark' && $name === 'style') {
                if (preg_match('/^background-color\s*:\s*(#[0-9a-f]{3,8}|rgba?\([^;)]+\)|var\(--[a-z0-9-]+\))\s*;?$/i', $value, $matches)) {
                    $node->setAttribute('style', 'background-color: '.$matches[1]);
                } else {
                    $node->removeAttribute($attr->name);
                }

                continue;
            }

            if (! in_array($name, $allowedAttrs, true)) {
                $node->removeAttribute($attr->name);

                continue;
            }

            if ($tag === 'a' && $name === 'href') {
                if (! self::isSafeUrl($value, allowMailto: true, allowHash: true)) {
                    $node->removeAttribute($attr->name);
                }

                continue;
            }

            if ($tag === 'a' && $name === 'target') {
                if ($value === '_blank') {
                    $node->setAttribute('rel', 'noopener noreferrer');
                } else {
                    $node->removeAttribute($attr->name);
                }

                continue;
            }

            if ($tag === 'img' && $name === 'src') {
                if (! self::isSafeUrl($value, allowMailto: false, allowHash: false)) {
                    $node->removeAttribute($attr->name);
                }

                continue;
            }

            if ($tag === 'input' && $name === 'type' && strtolower($value) !== 'checkbox') {
                $node->setAttribute('type', 'checkbox');
            }
        }

        if ($tag === 'img' && ! $node->hasAttribute('src')) {
            $node->parentNode?->removeChild($node);
        }
    }

    /**
     * Validate that a URL uses an allowed safe protocol (rejects javascript:, vbscript:, data:, etc.).
     */
    private static function isSafeUrl(string $url, bool $allowMailto, bool $allowHash): bool
    {
        $normalized = preg_replace('/[\x00-\x20\x7F]+/', '', $url) ?? '';

        if ($normalized === '') {
            return false;
        }

        if ($allowHash && str_starts_with($normalized, '#')) {
            return true;
        }

        if (str_starts_with($normalized, '/') && ! str_starts_with($normalized, '//')) {
            return true;
        }

        $scheme = strtolower((string) parse_url($normalized, PHP_URL_SCHEME));

        if (in_array($scheme, ['http', 'https'], true)) {
            return true;
        }

        return $allowMailto && $scheme === 'mailto';
    }
}
