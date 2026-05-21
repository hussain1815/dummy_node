export type Lang = 'js' | 'ts' | 'py' | 'java' | 'go' | 'ruby' | 'php';

export const LANGS: { id: Lang; label: string }[] = [
  { id: 'js',    label: 'JavaScript' },
  { id: 'ts',    label: 'TypeScript' },
  { id: 'py',    label: 'Python' },
  { id: 'java',  label: 'Java' },
  { id: 'go',    label: 'Go' },
  { id: 'ruby',  label: 'Ruby' },
  { id: 'php',   label: 'PHP' },
];

type Rule = [RegExp, string | ((...args: string[]) => string)];

function apply(src: string, rules: Rule[]): string {
  let out = src;
  for (const [re, rep] of rules) {
    out = typeof rep === 'string' ? out.replace(re, rep) : out.replace(re, rep as never);
  }
  return out;
}

// Each language → canonical "IR" close to JavaScript.
// Then IR → target language. Keeps rule count O(N) not O(N²).

// ---------- Source → JS-IR ----------

const toJS: Record<Lang, Rule[]> = {
  js: [],
  ts: [
    [/:\s*(?:string|number|boolean|any|void|unknown|object|never)(\[\])?/g, ''],
    [/<[A-Z][A-Za-z0-9_]*(?:<[^>]*>)?>/g, ''],
    [/\binterface\s+\w+\s*\{[^}]*\}/g, ''],
    [/\bexport\s+/g, ''],
  ],
  py: [
    [/^(\s*)#(.*)$/gm, '$1//$2'],
    [/\bdef\s+([A-Za-z_][\w]*)\s*\(([^)]*)\)\s*:\s*$/gm, 'function $1($2) {'],
    [/\bprint\(/g, 'console.log('],
    [/\bif\s+(.+?):\s*$/gm,    'if ($1) {'],
    [/\belif\s+(.+?):\s*$/gm,  '} else if ($1) {'],
    [/\belse\s*:\s*$/gm,       '} else {'],
    [/\bwhile\s+(.+?):\s*$/gm, 'while ($1) {'],
    [/\bfor\s+([A-Za-z_][\w]*)\s+in\s+range\((.+?)\)\s*:\s*$/gm, 'for (let $1 = 0; $1 < $2; $1++) {'],
    [/\bTrue\b/g,  'true'],
    [/\bFalse\b/g, 'false'],
    [/\bNone\b/g,  'null'],
    [/==/g,        '==='],
    [/!=/g,        '!=='],
    [/\band\b/g,   '&&'],
    [/\bor\b/g,    '||'],
    [/\bnot\b/g,   '!'],
  ],
  java: [
    [/\bpublic\s+(?:static\s+)?(?:void|int|String|boolean|double|long|float)\s+([A-Za-z_]\w*)\s*\(([^)]*)\)/g, 'function $1($2)'],
    [/\bSystem\.out\.println\(/g, 'console.log('],
    [/\bSystem\.out\.print\(/g,   'console.log('],
    [/\b(?:int|String|boolean|double|long|float)\s+([A-Za-z_]\w*)\s*=/g, 'let $1 ='],
    [/\bfor\s*\(\s*int\s+(\w+)\s*=\s*0\s*;\s*\1\s*<\s*(.+?)\s*;\s*\1\+\+\s*\)/g, 'for (let $1 = 0; $1 < $2; $1++)'],
  ],
  go: [
    [/\bfunc\s+([A-Za-z_]\w*)\s*\(([^)]*)\)(?:\s+\w+)?\s*\{/g, 'function $1($2) {'],
    [/\bfmt\.Println\(/g, 'console.log('],
    [/\bfmt\.Printf\(/g,  'console.log('],
    [/:=/g,                '='],
    [/\bvar\s+(\w+)\s+\w+/g, 'let $1'],
  ],
  ruby: [
    [/^(\s*)#(.*)$/gm, '$1//$2'],
    [/\bdef\s+([A-Za-z_]\w*)(?:\(([^)]*)\))?\s*$/gm, 'function $1($2) {'],
    [/\bputs\s+/g,  'console.log('],
    [/\bend\b/g,     '}'],
    [/\bnil\b/g,     'null'],
    [/\btrue\b/g,    'true'],
    [/\bfalse\b/g,   'false'],
  ],
  php: [
    [/<\?php\s*/g, ''],
    [/\?>/g, ''],
    [/\becho\s+/g, 'console.log('],
    [/\$([A-Za-z_]\w*)/g, '$1'],
    [/\bfunction\s+([A-Za-z_]\w*)\s*\(([^)]*)\)/g, 'function $1($2)'],
  ],
};

// ---------- JS-IR → Target ----------

const fromJS: Record<Lang, (src: string) => string> = {
  js: (s) => s,
  ts: (s) => s, // pass-through; TS is JS-superset
  py: (s) => {
    let o = s;
    o = o.replace(/\/\/(.*)$/gm, '#$1');
    o = o.replace(/\bfunction\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*\{/g, 'def $1($2):');
    o = o.replace(/\bconsole\.log\(/g, 'print(');
    o = o.replace(/\bif\s*\((.+?)\)\s*\{/g, 'if $1:');
    o = o.replace(/\}\s*else\s+if\s*\((.+?)\)\s*\{/g, 'elif $1:');
    o = o.replace(/\}\s*else\s*\{/g, 'else:');
    o = o.replace(/\bwhile\s*\((.+?)\)\s*\{/g, 'while $1:');
    o = o.replace(/\bfor\s*\(\s*(?:let|var|const)\s+(\w+)\s*=\s*0\s*;\s*\1\s*<\s*(.+?)\s*;\s*\1\+\+\s*\)\s*\{/g, 'for $1 in range($2):');
    o = o.replace(/===/g, '==').replace(/!==/g, '!=');
    o = o.replace(/&&/g, 'and').replace(/\|\|/g, 'or');
    o = o.replace(/\btrue\b/g, 'True').replace(/\bfalse\b/g, 'False').replace(/\bnull\b/g, 'None').replace(/\bundefined\b/g, 'None');
    o = o.replace(/\b(?:let|var|const)\s+/g, '');
    o = o.replace(/[};]\s*$/gm, '').replace(/\{\s*$/gm, '');
    return o;
  },
  java: (s) => {
    let o = s;
    o = o.replace(/\bfunction\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*\{/g, 'public static void $1($2) {');
    o = o.replace(/\bconsole\.log\(/g, 'System.out.println(');
    o = o.replace(/\b(?:let|const|var)\s+([A-Za-z_]\w*)\s*=\s*(["'`])/g, 'String $1 = $2');
    o = o.replace(/\b(?:let|const|var)\s+([A-Za-z_]\w*)\s*=/g, 'int $1 =');
    return `// NOTE: wrap into a class. Java requires class + main method.\n${o}`;
  },
  go: (s) => {
    let o = s;
    o = o.replace(/\bfunction\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*\{/g, 'func $1($2) {');
    o = o.replace(/\bconsole\.log\(/g, 'fmt.Println(');
    o = o.replace(/\b(?:let|const|var)\s+([A-Za-z_]\w*)\s*=/g, '$1 :=');
    return `// NOTE: Go needs 'package main' and 'import "fmt"' at the top.\n${o}`;
  },
  ruby: (s) => {
    let o = s;
    o = o.replace(/\/\/(.*)$/gm, '#$1');
    o = o.replace(/\bfunction\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*\{/g, 'def $1($2)');
    o = o.replace(/\bconsole\.log\(/g, 'puts ');
    o = o.replace(/\}\s*else\s+if\s*\((.+?)\)\s*\{/g, 'elsif $1');
    o = o.replace(/\}\s*else\s*\{/g, 'else');
    o = o.replace(/\bif\s*\((.+?)\)\s*\{/g, 'if $1');
    o = o.replace(/\}/g, 'end');
    o = o.replace(/===/g, '==').replace(/!==/g, '!=');
    o = o.replace(/\bnull\b/g, 'nil');
    o = o.replace(/\b(?:let|var|const)\s+/g, '');
    o = o.replace(/[;]\s*$/gm, '');
    return o;
  },
  php: (s) => {
    let o = s;
    o = o.replace(/\bfunction\s+([A-Za-z_]\w*)/g, 'function $1');
    o = o.replace(/\bconsole\.log\(/g, 'echo(');
    o = o.replace(/\b(?:let|const|var)\s+([A-Za-z_]\w*)/g, '$$$1');
    return `<?php\n${o}\n?>`;
  },
};

export function convertCode(input: string, from: Lang, to: Lang): string {
  if (from === to) return input;
  const ir = apply(input, toJS[from]);
  return fromJS[to](ir);
}

export const SAMPLES: Partial<Record<Lang, string>> = {
  js: `// fizzbuzz
function fizzbuzz(n) {
  for (let i = 0; i < n; i++) {
    if (i % 15 === 0) {
      console.log("FizzBuzz");
    } else if (i % 3 === 0) {
      console.log("Fizz");
    } else if (i % 5 === 0) {
      console.log("Buzz");
    } else {
      console.log(i);
    }
  }
}
`,
  py: `# fizzbuzz
def fizzbuzz(n):
    for i in range(n):
        if i % 15 == 0:
            print("FizzBuzz")
        elif i % 3 == 0:
            print("Fizz")
        elif i % 5 == 0:
            print("Buzz")
        else:
            print(i)
`,
  ts: `function greet(name: string): void {
  console.log("hello " + name);
}
`,
  java: `public static void greet(String name) {
  System.out.println("hello " + name);
}
`,
  go: `func greet(name string) {
  fmt.Println("hello " + name)
}
`,
  ruby: `def greet(name)
  puts "hello " + name
end
`,
  php: `<?php
function greet($name) {
  echo "hello " . $name;
}
?>
`,
};
