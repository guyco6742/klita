import { execFileSync } from 'node:child_process'
/** מאפס את מונה הניסיונות הכושלים במסד המקומי */
export default function reset() {
  execFileSync('npx', ['wrangler', 'd1', 'execute', 'klita', '--local', '--yes', '--command', 'DELETE FROM join_attempts'], { stdio: 'ignore', shell: process.platform === 'win32' })
}
