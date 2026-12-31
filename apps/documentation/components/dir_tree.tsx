import Terminal from './terminal';

/**
 * DirTree renders a simple directory structure tree.
 * Props:
 * - variant: 'unix' | 'windows'
 */
export default function DirTree({ variant = 'unix' }: { variant?: 'unix' | 'windows' }) {
  if (variant === 'windows') {
    return (
      <Terminal language="text">{`<extract-dir>
├─ bin\\
│  └─ nanocl.exe
└─ share\\
   └─ man\\
      └─ man1\\`}</Terminal>
    );
  }
  return (
    <Terminal language="text">{`.
├─ bin/
│  └─ nanocl
└─ share/
   └─ man/
      └─ man1/`}</Terminal>
  );
}
