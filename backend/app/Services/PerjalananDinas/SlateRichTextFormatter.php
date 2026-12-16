<?php

namespace App\Services\PerjalananDinas;

/**
 * Helper Service untuk mengonversi konten RichText (Slate JSON / HTML)
 * menjadi HTML rapi untuk mPDF maupun teks terstruktur untuk OpenTBS Word.
 */
class SlateRichTextFormatter
{
    /**
     * Pastikan elemen <li> yang berdiri sendiri terbungkus dalam tag <ul>.
     */
    public function sanitizeListHtml(string $html): string
    {
        if (trim($html) === '') {
            return $html;
        }

        $hasLi = stripos($html, '<li') !== false;
        $hasUl = stripos($html, '<ul') !== false;
        $hasOl = stripos($html, '<ol') !== false;

        if ($hasLi && ! $hasUl && ! $hasOl) {
            return '<ul style="margin: 5px 0; padding-left: 30px; list-style-type: disc;">'.$html.'</ul>';
        }

        return $html;
    }

    /**
     * Konversi struktur node Slate JSON atau teks biasa menjadi HTML.
     */
    public function slateToHtml($value): string
    {
        if ($value === null || $value === '') {
            return '-';
        }

        $data = $this->decodeSlateNodes($value);
        if (! is_array($data)) {
            return nl2br(e($value));
        }

        $html = '';
        foreach ($data as $node) {
            $html .= $this->renderSlateNode($node, null);
        }

        return $html ?: '-';
    }

    /**
     * Bersihkan tag HTML menjadi plain text multi-baris untuk dokumen Word.
     */
    public function cleanHtmlForWord($html): string
    {
        if (empty($html)) {
            return '-';
        }
        $text = str_replace(['<br>', '<br/>', '<br />', '</p>', '</div>', '</li>'], "\n", $html);
        $text = html_entity_decode(strip_tags($text));

        return trim(preg_replace("/[\r\n]+/", "\n", $text));
    }

    /**
     * Konversi konten Slate JSON atau HTML menjadi teks berbaris untuk template Word.
     */
    public function formatRichTextForWord($value): string
    {
        if ($value === null || $value === '') {
            return '-';
        }

        $nodes = $this->decodeSlateNodes($value);
        if (! is_array($nodes)) {
            return $this->cleanHtmlForWord($value);
        }

        $lines = [];
        $counters = [];
        $this->collectSlateLines($nodes, $lines, null, $counters);
        $lines = array_filter(array_map('trim', $lines), fn ($t) => $t !== '');

        return empty($lines) ? '-' : implode("\n", $lines);
    }

    private function decodeSlateNodes($value): ?array
    {
        if (is_array($value)) {
            return $value;
        }
        $trimmed = trim((string) $value);
        if ($trimmed !== '' && ($trimmed[0] === '[' || $trimmed[0] === '{')) {
            $decoded = json_decode($trimmed, true);
            if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                return $decoded;
            }
        }

        return null;
    }

    private function renderSlateNode($node, $parentType = null): string
    {
        if (isset($node['text'])) {
            $text = e($node['text']);
            if (! empty($node['bold'])) {
                $text = '<strong>'.$text.'</strong>';
            }
            if (! empty($node['italic'])) {
                $text = '<em>'.$text.'</em>';
            }
            if (! empty($node['underline'])) {
                $text = '<u>'.$text.'</u>';
            }
            if (! empty($node['code'])) {
                $text = '<code>'.$text.'</code>';
            }

            return $text;
        }

        $type = $node['type'] ?? 'paragraph';
        $childrenHtml = '';
        if (isset($node['children']) && is_array($node['children'])) {
            foreach ($node['children'] as $child) {
                $childrenHtml .= $this->renderSlateNode($child, $type);
            }
        }

        return match ($type) {
            'block-quote' => '<blockquote style="border-left: 3px solid #ccc; padding-left: 10px; color: #666; margin: 5px 0;">'.$childrenHtml.'</blockquote>',
            'bulleted-list' => '<ul style="margin: 5px 0; padding-left: 30px; list-style-type: disc; list-style-position: outside;">'.$childrenHtml.'</ul>',
            'numbered-list' => '<ol style="margin: 5px 0; padding-left: 30px; list-style-type: decimal; list-style-position: outside;">'.$childrenHtml.'</ol>',
            'list-item' => ($parentType !== 'bulleted-list' && $parentType !== 'numbered-list')
                ? '<ul style="margin: 5px 0; padding-left: 30px; list-style-type: disc; list-style-position: outside;"><li style="text-align: justify; margin: 2px 0;">'.$childrenHtml.'</li></ul>'
                : '<li style="text-align: justify; margin: 2px 0;">'.$childrenHtml.'</li>',
            'heading-one' => '<h1 style="font-size: 14pt; font-weight: bold; margin: 10px 0;">'.$childrenHtml.'</h1>',
            'heading-two' => '<h2 style="font-size: 12pt; font-weight: bold; margin: 8px 0;">'.$childrenHtml.'</h2>',
            default => trim(strip_tags($childrenHtml)) === ''
                ? '<p style="margin: 0;">&nbsp;</p>'
                : '<p style="margin: 0 0 5px 0;">'.$childrenHtml.'</p>',
        };
    }

    private function collectSlateLines($nodes, array &$lines, $parentType = null, array &$counters = []): void
    {
        foreach ($nodes as $node) {
            if (! is_array($node)) {
                continue;
            }
            $type = $node['type'] ?? null;

            if ($type === 'bulleted-list' || $type === 'numbered-list') {
                if ($type === 'numbered-list' && ! isset($counters['numbered'])) {
                    $counters['numbered'] = 1;
                }
                if (is_array($node['children'] ?? null)) {
                    $this->collectSlateLines($node['children'], $lines, $type, $counters);
                }
                continue;
            }

            if ($type === 'list-item') {
                $textParts = [];
                $this->collectSlatePlainTexts($node['children'] ?? [], $textParts);
                $text = trim(implode('', $textParts));
                if ($text === '') {
                    continue;
                }

                if ($parentType === 'bulleted-list') {
                    $lines[] = '- '.$text;
                } elseif ($parentType === 'numbered-list') {
                    $num = $counters['numbered'] ?? 1;
                    $lines[] = $num.'. '.$text;
                    $counters['numbered'] = $num + 1;
                } else {
                    $lines[] = $text;
                }
                continue;
            }

            if (isset($node['text']) && is_string($node['text'])) {
                $text = trim($node['text']);
                if ($text !== '') {
                    $lines[] = $text;
                }
                continue;
            }

            if (isset($node['children']) && is_array($node['children'])) {
                $textParts = [];
                $this->collectSlatePlainTexts($node['children'], $textParts);
                $text = trim(implode('', $textParts));
                if ($text !== '') {
                    $lines[] = $text;
                }
            }
        }
    }

    private function collectSlatePlainTexts($nodes, array &$parts): void
    {
        foreach ($nodes as $node) {
            if (! is_array($node)) {
                continue;
            }
            if (isset($node['text']) && is_string($node['text'])) {
                $parts[] = $node['text'];
            }
            if (isset($node['children']) && is_array($node['children'])) {
                $this->collectSlatePlainTexts($node['children'], $parts);
            }
        }
    }
}
