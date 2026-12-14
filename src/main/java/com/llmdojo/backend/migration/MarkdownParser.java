package com.llmdojo.backend.migration;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** 解析 llmdojo 内容 .md 的约定结构:# 标题、> 引言、Canonical:/Last updated: 行、## 章节 */
public final class MarkdownParser {

    public record Parsed(
            String title,
            String blurb,
            String updatedAt,
            String introBody,
            Map<String, String> sections) {
    }

    private static final Pattern LINK_ITEM = Pattern.compile("^[-*] \\[([^]]+)]\\(([^)]+)\\)");
    private static final Pattern NUMBERED_ITEM = Pattern.compile("^\\d+\\.\\s+(.+)$");

    private MarkdownParser() {
    }

    public static Parsed parse(String text) {
        String[] lines = text.split("\n", -1);
        String title = null;
        String blurb = null;
        String updatedAt = null;
        int firstSection = lines.length;
        int headerEnd = 0;

        for (int i = 0; i < lines.length; i++) {
            String line = lines[i].trim();
            if (line.startsWith("## ")) {
                firstSection = i;
                break;
            }
            if (title == null && line.startsWith("# ")) {
                title = line.substring(2).trim();
            }
            if (blurb == null && line.startsWith("> ")) {
                blurb = line.substring(2).trim();
            }
            if (updatedAt == null && line.startsWith("Last updated:")) {
                updatedAt = line.substring("Last updated:".length()).trim();
            }
            if (line.startsWith("#") || line.startsWith(">") || line.startsWith("Canonical:")
                    || line.startsWith("Last updated:")) {
                headerEnd = i;
            }
        }

        Map<String, String> sections = new LinkedHashMap<>();
        int start = firstSection;
        while (start < lines.length) {
            String heading = lines[start].trim().substring(3).trim();
            int end = start + 1;
            while (end < lines.length && !lines[end].trim().startsWith("## ")) {
                end++;
            }
            sections.put(heading, join(lines, start + 1, end));
            start = end;
        }

        String introBody = join(lines, headerEnd + 1, firstSection);
        return new Parsed(title, blurb, updatedAt, introBody, sections);
    }

    /** 解析 "- [文本](url)" 列表,返回 {text, url} 对 */
    public static List<String[]> linkItems(String sectionText) {
        List<String[]> items = new ArrayList<>();
        for (String line : sectionText.split("\n")) {
            Matcher m = LINK_ITEM.matcher(line.trim());
            if (m.matches()) {
                items.add(new String[]{m.group(1).trim(), m.group(2).trim()});
            }
        }
        return items;
    }

    /** 解析 "1. 标题" 编号列表 */
    public static List<String> numberedItems(String sectionText) {
        List<String> items = new ArrayList<>();
        for (String line : sectionText.split("\n")) {
            Matcher m = NUMBERED_ITEM.matcher(line.trim());
            if (m.matches()) {
                items.add(m.group(1).trim());
            }
        }
        return items;
    }

    public static String slugify(String title) {
        String s = title.toLowerCase()
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        return s;
    }

    private static String join(String[] lines, int from, int to) {
        StringBuilder sb = new StringBuilder();
        for (int i = from; i < to; i++) {
            if (sb.length() > 0) {
                sb.append('\n');
            }
            sb.append(lines[i]);
        }
        return sb.toString().trim();
    }
}
