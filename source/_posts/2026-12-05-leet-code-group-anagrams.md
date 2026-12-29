---
title: 力扣 100 - 字母异位词分组
date: 2026-12-05 11:29:00
tags:
- 码不能停
- 力扣
categories:
- [码不能停]
- [力扣]
---

> 给你一个字符串数组，请你将字母异位词组合在一起。可以按任意顺序返回结果列表。

```
示例 1:
输入: strs = ["eat", "tea", "tan", "ate", "nat", "bat"]
输出: [["bat"],["nat","tan"],["ate","eat","tea"]]

解释：
在 strs 中没有字符串可以通过重新排列来形成 "bat"。
字符串 "nat" 和 "tan" 是字母异位词，因为它们可以重新排列以形成彼此。
字符串 "ate" ，"eat" 和 "tea" 是字母异位词，因为它们可以重新排列以形成彼此。

示例 2:
输入: strs = [""]
输出: [[""]]

示例 3:
输入: strs = ["a"]
输出: [["a"]]
```

我发现问题的难度之一不是不会做，而是他喵的看不懂题，如果说统计字符串中各字符出现的次数，相同的放到一起就变得好理解很多……

```php
class Solution {

    /**
     * @param String[] $strs
     * @return String[][]
     */
    function groupAnagrams($strs) {
        $map = [];
        foreach($strs as $k => $v){
            $items = str_split($v);
            sort($items);

            $str = implode('', $items);
            $map[$str][] = $v;
        }

        return array_values($map);
    }
}
```

难了挺多的，关键是要找 “指纹”，只要两个字符串的指纹相同，它们就属于异位词。
