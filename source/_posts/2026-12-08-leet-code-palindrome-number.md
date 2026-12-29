---
title: 力扣 100 - 回文数
date: 2026-12-08 10:46:00
tags:
- 码不能停
- 力扣
categories:
- [码不能停]
- [力扣]
---

> 给你一个整数 x ，如果 x 是一个回文整数，返回 true ；否则，返回 false 。
>
>回文数是指正序（从左向右）和倒序（从右向左）读都是一样的整数。
>
>例如，121 是回文，而 123 不是。

```
示例 1：
输入：x = 121
输出：true

示例 2：
输入：x = -121
输出：false
解释：从左向右读, 为 -121 。 从右向左读, 为 121- 。因此它不是一个回文数。

示例 3：
输入：x = 10
输出：false
解释：从右向左读, 为 01 。因此它不是一个回文数。
```

看到题目，第一反应是第一个跟最后一个做比较，以此类推。
做完发现也没问题，但当 AI 看了一遍，发现其实对比一半就够了。

#### 字符串比较

```php
class Solution {

    /**
     * @param Integer $x
     * @return Boolean
     */
    function isPalindrome($x) {
        if($x < 0){
            return false;
        }

        $s = (string) $x;
        $len = strlen($s);
        $mid = intdiv($len, 2);
        for ($i = 0; $i < $mid; $i++) {
            if($s[$i] !== $s[$len - 1 - $i]){
                return false;
            }
        }

        return true;
    }
}
```

#### 更优解

话说，为啥我就不能在第一时间想到这种解法呢？
```php
class Solution {

    /**
     * @param Integer $x
     * @return Boolean
     */
    function isPalindrome($x) {
        if($x < 0 || ($x % 10 === 0 && $x !== 0)){
            return false;
        }

        $y = 0;
        while($x > $y){
            $y = $y * 10 + $x % 10;
            $x = intdiv($x, 10);
        }
        return ($y === $x || intdiv($y, 10) === $x);
    }
}
```