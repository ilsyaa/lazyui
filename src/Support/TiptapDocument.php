<?php

namespace LazyUI\Support;

use DOMDocument;
use DOMElement;
use DOMNode;

class TiptapDocument
{
    /**
     * Standard document page dimensions in centimeters (portrait).
     *
     * @var array<string, array{label: string, widthCm: float, heightCm: float}>
     */
    public const array PAGE_FORMATS = [
        'A4' => ['label' => 'A4', 'widthCm' => 21.0, 'heightCm' => 29.7],
        'Letter' => ['label' => 'Letter', 'widthCm' => 21.59, 'heightCm' => 27.94],
        'Legal' => ['label' => 'Legal', 'widthCm' => 21.59, 'heightCm' => 35.56],
        'A5' => ['label' => 'A5', 'widthCm' => 14.8, 'heightCm' => 21.0],
    ];

    /**
     * Curated document font families with clean system fallbacks.
     *
     * @var array<string, list<array{label: string, subtitle: string, value: string}>>
     */
    public const array FONT_GROUPS = [
        'Default' => [
            ['label' => 'Default font', 'subtitle' => 'Use document default (Carlito / Sans)', 'value' => ''],
        ],
        'Recommended' => [
            ['label' => 'Carlito', 'subtitle' => 'Calibri-like', 'value' => 'Carlito, Calibri, ui-sans-serif, system-ui, sans-serif'],
            ['label' => 'Inter', 'subtitle' => 'Modern UI sans', 'value' => 'Inter, ui-sans-serif, system-ui, sans-serif'],
            ['label' => 'Source Sans 3', 'subtitle' => 'Aptos-like', 'value' => '"Source Sans 3", "Segoe UI", system-ui, sans-serif'],
            ['label' => 'Noto Sans', 'subtitle' => 'Helvetica-like', 'value' => '"Noto Sans", Helvetica, Arial, sans-serif'],
        ],
        'Office classics' => [
            ['label' => 'Arimo', 'subtitle' => 'Arial-like', 'value' => 'Arimo, Arial, Helvetica, sans-serif'],
            ['label' => 'Tinos', 'subtitle' => 'Times-like', 'value' => 'Tinos, "Times New Roman", Georgia, serif'],
            ['label' => 'Georgia', 'subtitle' => 'Editorial serif', 'value' => 'Georgia, Cambria, "Times New Roman", serif'],
            ['label' => 'Cousine', 'subtitle' => 'Courier New-like', 'value' => 'Cousine, "Courier New", ui-monospace, monospace'],
        ],
    ];

    /**
     * Standard document font sizes (px).
     *
     * @var list<int>
     */
    public const array FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 24, 30, 36, 48, 60, 72, 96];

    /**
     * Text color palette for document ink.
     *
     * @var list<array{label: string, color: string}>
     */
    public const array TEXT_COLORS = [
        ['label' => 'Black', 'color' => '#18181b'],
        ['label' => 'Slate', 'color' => '#475569'],
        ['label' => 'Red', 'color' => '#dc2626'],
        ['label' => 'Orange', 'color' => '#ea580c'],
        ['label' => 'Amber', 'color' => '#d97706'],
        ['label' => 'Emerald', 'color' => '#059669'],
        ['label' => 'Blue', 'color' => '#2563eb'],
        ['label' => 'Violet', 'color' => '#7c3aed'],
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
     * Allowed HTML tags and non-style attributes for document content.
     *
     * @var array<string, list<string>>
     */
    private const array ALLOWED_TAGS = [
        'p' => [],
        'br' => [],
        'div' => [],
        'span' => [],
        'h1' => [],
        'h2' => [],
        'h3' => [],
        'h4' => [],
        'strong' => [],
        'b' => [],
        'em' => [],
        'i' => [],
        'u' => [],
        's' => [],
        'del' => [],
        'mark' => ['data-color'],
        'sub' => [],
        'sup' => [],
        'code' => [],
        'pre' => [],
        'blockquote' => [],
        'ul' => ['data-type'],
        'ol' => ['start'],
        'li' => ['data-type', 'data-checked'],
        'label' => [],
        'input' => ['type', 'checked', 'disabled'],
        'a' => ['href', 'target', 'rel'],
        'img' => ['src', 'alt', 'title'],
        'table' => [],
        'thead' => [],
        'tbody' => [],
        'tfoot' => [],
        'tr' => [],
        'th' => ['colspan', 'rowspan'],
        'td' => ['colspan', 'rowspan'],
        'colgroup' => [],
        'col' => [],
        'hr' => ['data-page-break'],
    ];

    /**
     * Sanitize document HTML on the server while preserving safe typography styles
     * (font-family, font-size, color, background-color, text-align).
     */
    public static function sanitize(?string $html): string
    {
        if ($html === null || trim($html) === '') {
            return '';
        }

        $dom = new DOMDocument('1.0', 'UTF-8');
        $previousLibxml = libxml_use_internal_errors(true);

        $wrapped = '<?xml encoding="UTF-8"><div data-lazy-doc-root>'.$html.'</div>';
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

        self::sanitizeChildren($root);

        $output = '';
        foreach ($root->childNodes as $child) {
            $output .= $dom->saveHTML($child);
        }

        return trim($output);
    }

    private static function sanitizeChildren(DOMNode $parent): void
    {
        foreach (iterator_to_array($parent->childNodes) as $node) {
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

            self::sanitizeChildren($node);

            if (! array_key_exists($tag, self::ALLOWED_TAGS)) {
                while ($node->firstChild !== null) {
                    $parent->insertBefore($node->firstChild, $node);
                }
                $parent->removeChild($node);

                continue;
            }

            self::sanitizeAttributes($node, $tag, self::ALLOWED_TAGS[$tag]);
        }
    }

    /**
     * @param  list<string>  $allowedAttrs
     */
    private static function sanitizeAttributes(DOMElement $node, string $tag, array $allowedAttrs): void
    {
        foreach (iterator_to_array($node->attributes ?? []) as $attr) {
            $name = strtolower($attr->name);
            $value = trim($attr->value);

            if ($name === 'style') {
                $safeStyle = self::sanitizeStyle($value, $tag);
                if ($safeStyle !== '') {
                    $node->setAttribute('style', $safeStyle);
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
     * Allow only safe CSS declarations for document formatting.
     */
    private static function sanitizeStyle(string $rawStyle, string $tag): string
    {
        if (preg_match('/url\s*\(|expression\s*\(|javascript:|behavior\s*:/i', $rawStyle)) {
            return '';
        }

        $safe = [];
        foreach (explode(';', $rawStyle) as $declaration) {
            if (! str_contains($declaration, ':')) {
                continue;
            }

            [$prop, $val] = array_map('trim', explode(':', $declaration, 2));
            $prop = strtolower($prop);

            if ($prop === 'text-align' && in_array($tag, ['p', 'h1', 'h2', 'h3', 'h4', 'img', 'td', 'th'], true)) {
                if (preg_match('/^(left|center|right|justify)$/i', $val)) {
                    $safe[] = 'text-align: '.strtolower($val);
                }
            } elseif ($prop === 'font-size' && in_array($tag, ['span', 'p', 'h1', 'h2', 'h3', 'h4'], true)) {
                if (preg_match('/^\d{1,3}(\.\d+)?(px|pt|rem|em)$/i', $val)) {
                    $safe[] = 'font-size: '.strtolower($val);
                }
            } elseif ($prop === 'font-family' && in_array($tag, ['span', 'p', 'h1', 'h2', 'h3', 'h4'], true)) {
                if (preg_match('/^[a-zA-Z0-9\s,"\'\-]+$/', $val)) {
                    $safe[] = 'font-family: '.$val;
                }
            } elseif (($prop === 'color' || $prop === 'background-color') && in_array($tag, ['span', 'mark', 'p', 'td', 'th'], true)) {
                if (preg_match('/^(#[0-9a-f]{3,8}|rgba?\([0-9.,\s%]+\))$/i', $val)) {
                    $safe[] = "{$prop}: {$val}";
                }
            }
        }

        return implode('; ', $safe);
    }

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
