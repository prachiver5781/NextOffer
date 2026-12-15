export const topics = [
  {
    id: "arrays",
    title: "Arrays & Searching",
    type: "DSA",
    level: "Beginner",
    description: "Master array traversal, searching algorithms, in-place manipulation, and basic two-pointer techniques.",
    questions: [
      {
        id: "arr-1",
        title: "Two Sum",
        difficulty: "Easy",
        prompt: "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.",
        inputFormat: "Array nums and integer target.",
        outputFormat: "JSON array of two 0-based indices, e.g. [ 0, 1 ].",
        constraints: "2 <= nums.length <= 10^4; exactly one valid pair exists.",
        starterCode: "function twoSum(nums, target) {\n  const map = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const complement = target - nums[i];\n    if (map.has(complement)) {\n      return [map.get(complement), i];\n    }\n    map.set(nums[i], i);\n  }\n  return [];\n}\n\nconsole.log(JSON.stringify(twoSum([2, 7, 11, 15], 9)));\n",
        sampleTest: "Input: nums = [2, 7, 11, 15], target = 9 => Output: [0,1]",
        testCases: [
          { input: "", expectedOutput: "[0,1]" }
        ]
      },
      {
        id: "arr-2",
        title: "Find the Largest and Second Largest Element",
        difficulty: "Easy",
        prompt: "Write a function that returns the largest and second largest distinct numbers in an integer array.",
        inputFormat: "Integer array nums.",
        outputFormat: "Object or pair showing largest and secondLargest.",
        constraints: "2 <= arr.length <= 10^5.",
        starterCode: "// Language: JavaScript\nfunction findTwoLargest(arr) {\n  let first = -Infinity;\n  let second = -Infinity;\n  \n  for (let num of arr) {\n    if (num > first) {\n      second = first;\n      first = num;\n    } else if (num > second && num !== first) {\n      second = num;\n    }\n  }\n  \n  return `${first} ${second}`;\n}\n\nconsole.log(findTwoLargest([12, 35, 1, 10, 34, 1]));\n",
        sampleTest: "Input: [12, 35, 1, 10, 34, 1] => Output: 35 34",
        testCases: [
          { input: "", expectedOutput: "35 34" }
        ]
      },
      {
        id: "arr-3",
        title: "Reverse an Array In-Place",
        difficulty: "Easy",
        prompt: "Reverse an array without allocating extra array space using two pointers.",
        inputFormat: "Integer array arr.",
        outputFormat: "JSON array in reversed order.",
        constraints: "1 <= arr.length <= 10^5; O(1) extra space.",
        starterCode: "function reverseArray(arr) {\n  let left = 0, right = arr.length - 1;\n  while (left < right) {\n    [arr[left], arr[right]] = [arr[right], arr[left]];\n    left++;\n    right--;\n  }\n  return arr;\n}\n\nconsole.log(JSON.stringify(reverseArray([1, 2, 3, 4, 5])));\n",
        sampleTest: "Input: [1, 2, 3, 4, 5] => Output: [5,4,3,2,1]",
        testCases: [
          { input: "", expectedOutput: "[5,4,3,2,1]" }
        ]
      },
      {
        id: "arr-4",
        title: "Move Zeroes to End",
        difficulty: "Medium",
        prompt: "Given an array of integers, move all 0's to the end while maintaining the relative order of non-zero elements.",
        inputFormat: "Integer array nums.",
        outputFormat: "JSON array with zeroes shifted to the end.",
        constraints: "1 <= nums.length <= 10^4; in-place modification.",
        starterCode: "function moveZeroes(nums) {\n  let lastNonZero = 0;\n  for (let i = 0; i < nums.length; i++) {\n    if (nums[i] !== 0) {\n      [nums[lastNonZero], nums[i]] = [nums[i], nums[lastNonZero]];\n      lastNonZero++;\n    }\n  }\n  return nums;\n}\n\nconsole.log(JSON.stringify(moveZeroes([0, 1, 0, 3, 12])));\n",
        sampleTest: "Input: [0, 1, 0, 3, 12] => Output: [1,3,12,0,0]",
        testCases: [
          { input: "", expectedOutput: "[1,3,12,0,0]" }
        ]
      }
    ]
  },
  {
    id: "strings",
    title: "Strings & Frequency Counting",
    type: "DSA",
    level: "Beginner",
    description: "Practice string manipulation, palindrome checks, anagram detection, and frequency maps.",
    questions: [
      {
        id: "str-1",
        title: "Valid Palindrome Check",
        prompt: "Determine if a string is a palindrome, considering only alphanumeric characters and ignoring cases.",
        starterCode: "function isPalindrome(s) {\n  const clean = s.toLowerCase().replace(/[^a-z0-9]/g, '');\n  return clean === clean.split('').reverse().join('');\n}\n\nconsole.log(isPalindrome('A man, a plan, a canal: Panama'));",
        sampleTest: "Input: 'A man, a plan, a canal: Panama' => Output: true"
      },
      {
        id: "str-2",
        title: "Valid Anagrams",
        prompt: "Given two strings s and t, return true if t is an anagram of s, and false otherwise.",
        starterCode: "function isAnagram(s, t) {\n  if (s.length !== t.length) return false;\n  const count = {};\n  for (let char of s) count[char] = (count[char] || 0) + 1;\n  for (let char of t) {\n    if (!count[char]) return false;\n    count[char]--;\n  }\n  return true;\n}",
        sampleTest: "Input: s = 'anagram', t = 'nagaram' => Output: true"
      },
      {
        id: "str-3",
        title: "First Non-Repeating Character",
        prompt: "Find the first character in a string that occurs only once and return its index.",
        starterCode: "function firstUniqChar(s) {\n  const map = {};\n  for (let c of s) map[c] = (map[c] || 0) + 1;\n  for (let i = 0; i < s.length; i++) {\n    if (map[s[i]] === 1) return i;\n  }\n  return -1;\n}",
        sampleTest: "Input: 'leetcode' => Output: 0"
      }
    ]
  },
  {
    id: "html-css",
    title: "HTML5 & Modern CSS3",
    type: "Frontend",
    level: "Beginner",
    description: "Semantic tags, accessibility basics, CSS Box Model, Flexbox, CSS Grid, media queries, and mobile-first layouts.",
    questions: [
      {
        id: "hc-1",
        title: "Explain the CSS Box Model and box-sizing: border-box",
        prompt: "Explain content, padding, border, and margin. Why is * { box-sizing: border-box; } standard in modern web development?",
        starterCode: "/* Explain CSS Box Model with code snippet */\n.card {\n  box-sizing: border-box;\n  width: 300px;\n  padding: 20px;\n  border: 2px solid #6366f1;\n  margin: 15px;\n}",
        sampleTest: "Key points: Content, Padding, Border, Margin, Box-sizing difference."
      },
      {
        id: "hc-2",
        title: "Flexbox vs CSS Grid - When to use which?",
        prompt: "Compare 1D layout (Flexbox) vs 2D layout (Grid) with common UI patterns.",
        starterCode: "/* Flexbox: 1D row/column */\n.navbar { display: flex; justify-content: space-between; }\n\n/* Grid: 2D responsive dashboards */\n.dashboard-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px; }",
        sampleTest: "1D (Flexbox) vs 2D (Grid) layout comparison."
      }
    ]
  },
  {
    id: "javascript-es6",
    title: "JavaScript & ES6+ Core",
    type: "JavaScript",
    level: "Beginner",
    description: "Variables, Arrow functions, Destructuring, Spread/Rest, Modules, Promises, async/await, and localStorage.",
    questions: [
      {
        id: "js-1",
        title: "let, const vs var - Scope, Hoisting & TDZ",
        prompt: "Explain function scope vs block scope, variable hoisting, and Temporal Dead Zone (TDZ).",
        starterCode: "// Example demonstrating Block Scope & TDZ\nfunction scopeDemo() {\n  let a = 10;\n  if (true) {\n    let a = 20;\n    var b = 30;\n  }\n  console.log(a); // 10\n  console.log(b); // 30\n}\nscopeDemo();",
        sampleTest: "Block scope vs Function scope, Hoisting behavior, TDZ."
      },
      {
        id: "js-2",
        title: "Async/Await with Fetch API & Error Handling",
        prompt: "Write a resilient async function using fetch with try-catch and response.ok verification.",
        starterCode: "async function fetchUserData(userId) {\n  try {\n    const res = await fetch(`https://jsonplaceholder.typicode.com/users/${userId}`);\n    if (!res.ok) throw new Error('Fetch failed');\n    return await res.json();\n  } catch (err) {\n    console.error(err);\n  }\n}",
        sampleTest: "Demonstrates async/await, response.ok check, try/catch block."
      }
    ]
  },
  {
    id: "react-basics",
    title: "React Fundamentals & Components",
    type: "React",
    level: "Intermediate",
    description: "Component-based architecture, JSX, Props, State, Lists & Keys, and Controlled Components.",
    questions: [
      {
        id: "rc-1",
        title: "Controlled Component vs Uncontrolled Component",
        prompt: "Build a controlled input form with validation and clear state management.",
        starterCode: "import { useState } from 'react';\n\nfunction LoginForm() {\n  const [email, setEmail] = useState('');\n  return (\n    <form onSubmit={(e) => { e.preventDefault(); console.log(email); }}>\n      <input value={email} onChange={(e) => setEmail(e.target.value)} />\n      <button type='submit'>Submit</button>\n    </form>\n  );\n}",
        sampleTest: "React state driving input value with onChange event."
      }
    ]
  },
  {
    id: "react-hooks",
    title: "React Hooks Deep Dive",
    type: "React",
    level: "Intermediate",
    description: "Master useState, useEffect, useRef, useMemo, useCallback, and Custom Hooks.",
    questions: [
      {
        id: "hk-1",
        title: "useEffect Lifecycle: Mount, Update & Cleanup",
        prompt: "Write a custom hook or component that sets up a window resize listener with proper cleanup.",
        starterCode: "import { useState, useEffect } from 'react';\n\nfunction useWindowWidth() {\n  const [width, setWidth] = useState(window.innerWidth);\n  useEffect(() => {\n    const handleResize = () => setWidth(window.innerWidth);\n    window.addEventListener('resize', handleResize);\n    return () => window.removeEventListener('resize', handleResize);\n  }, []);\n  return width;\n}",
        sampleTest: "Cleanup function prevents memory leaks."
      }
    ]
  }
];
