---
title: 力扣 100 - 有效的括号
date: 2026-12-11 11:41:00
tags:
- 码不能停
- 力扣
categories:
- [码不能停]
- [力扣]
---

> 给定一个只包括 '('，')'，'{'，'}'，'['，']' 的字符串 s ，判断字符串是否有效。
>
> 有效字符串需满足：
>
> 左括号必须用相同类型的右括号闭合。
> 左括号必须以正确的顺序闭合。
> 每个右括号都有一个对应的相同类型的左括号。

```
示例 1：
输入：s = "()"
输出：true

示例 2：
输入：s = "()[]{}"
输出：true

示例 3：
输入：s = "(]"
输出：false

示例 4：
输入：s = "([])"
输出：true

示例 5：
输入：s = "([)]"
输出：false
```

看到这个题目的第一反应就是入栈出栈，试了一下，嘿。

```php
class Solution {

    /**
     * @param String $s
     * @return Boolean
     */
    function isValid($s) {
        if(empty($s)) return false;

        $enums = [
            '(' => ')',
            '[' => ']',
            '{' => '}'
        ];

        $left = array_keys($enums);
        $right = array_values($enums);
        $len = strlen($s);

        $list = [];
        for ($i = 0; $i < $len; $i++) {
            $str = $s[$i];
            // 左侧符号，入栈
            if (in_array($str, $left)) {
                $list[] = $str;
            }

            // 右侧符号，出栈
            if (in_array($str, $right)) {
                if (empty($list)) {
                    return false;
                }
                $last = array_pop($list);
                if(isset($enums[$last]) && $enums[$last] !== $str){
                    return false;
                }
            }
        }
        return empty($list);
    }
}
```

做完看了眼评论区，发现有些人真是天才：
```
class Solution {

    /**
     * @param String $s
     * @return Boolean
     */
    function isValid($s) {
        $pairs = ['()', '{}', '[]'];
        while (array_any($pairs, fn($v) => str_contains($s, $v))) {
            $s = str_replace($pairs, '', $s);
        }
        return empty($s);
    }
}
```

但是力扣考察的应该还是堆栈，这个方案看个乐就行了。

