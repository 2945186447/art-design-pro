export const releasePlatforms = [
  { value: 'windows-x86_64', label: 'Windows x64', accept: '.exe' },
  { value: 'windows-aarch64', label: 'Windows ARM64', accept: '.exe' },
  { value: 'windows-x86', label: 'Windows x86', accept: '.exe' },
  { value: 'darwin-aarch64', label: 'macOS Apple 芯片', accept: '.zip' },
  { value: 'darwin-x86_64', label: 'macOS Intel', accept: '.zip' },
  { value: 'linux-x86_64', label: 'Linux x64', accept: '.AppImage,.deb,.rpm,.pkg.tar.zst,.pacman' },
  {
    value: 'linux-aarch64',
    label: 'Linux ARM64',
    accept: '.AppImage,.deb,.rpm,.pkg.tar.zst,.pacman'
  }
]
export const releaseChannel = {
  stable: { label: '稳定版', type: 'primary' },
  preview: { label: '预览版', type: 'warning' }
} as const
export const releaseStatus = {
  published: { label: '已发布', type: 'success' },
  withdrawn: { label: '已撤回', type: 'info' }
} as const
export const releasePolicy = {
  mandatory: { label: '强制更新', type: 'danger' },
  optional: { label: '可选更新', type: 'info' }
} as const
export const releasePlatformName = (value: string) =>
  releasePlatforms.find((item) => item.value === value)?.label ?? value
export const maxReleaseBytes = 2 * 1024 ** 3
