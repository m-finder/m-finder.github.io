---
title: 力扣 100 - 最长公共前缀
date: 2026-12-09 14:41:00
tags:
- 码不能停
- 力扣
categories:
- [码不能停]
- [力扣]
---

> 编写一个函数来查找字符串数组中的最长公共前缀。
>
> 如果不存在公共前缀，返回空字符串 ""。

```
示例 1：
输入：
$strs = ["flower", "flow", "flight"];
输出："fl"

示例 2：
输入：
$strs = ["dog", "racecar", "car"];
输出：""
解释：输入不存在公共前缀。
```

自己做出来的题 +1， 虽然不是最优解，但是好像真的长了脑子。

```php
class Solution {

    /**
     * @param String[] $strs
     * @return String
     */
    function longestCommonPrefix($strs) {
        $first = $strs[0];
        $len = strlen($first);
        $total = count($strs);
        $j = 0;
        for ($i = 0; $i < $len; $i++) {
            $j = 1;
            while ($j < $total) {
                if (!isset($strs[$j][$i]) || $first[$i] !== $strs[$j][$i]) {
                    break 2;
                }
                $j++;
            }
        }
        return substr($first, 0, $j);
    }
}
```

看到评论区有人说先给数组排个序，然后匹配第一个和最后一个就行了，这好像也是个不错的思路。

尝试过程中出现各种离奇场景，好在最终也通过了。

而且速度好像还更快了。

```php
class Solution {

    /**
     * @param String[] $strs
     * @return String
     */
    function longestCommonPrefix($strs) {

        sort($strs);

        $first = $strs[0];
        $last = $strs[count($strs) - 1];
        $len = strlen($first);

        $str = '';
        for ($i = 0; $i < $len; $i++) {
            if ($first[$i] === $last[$i]) {
                $str .= $first[$i];
            }
            
            if ($first[$i] != $last[$i]) {
                return $str;
            }

        }
        return $str;
    }
}
```

