const nanoclMajorVersion = '0.19';
export const daemonVersions = [nanoclMajorVersion, '0.18', '0.17', '0.16', '0.15', '0.14', '0.13', '0.12'];
const ncproxyMajorVersion = '0.16';
const ncdnsMajorVersion = '0.11';
const nanoclLatestBinaryVersion = '0.19.0';
const nanoclGithubRepository = 'https://github.com/next-hat/nanocl';
const nanoclReleasesUrl = `${nanoclGithubRepository}/releases`
const nanoclReleaseTag = `nanocl-${nanoclLatestBinaryVersion}`
const nanoclReleaseUrl = `${nanoclReleasesUrl}/tag/${nanoclReleaseTag}`
const nanoclDownloadUrl = `${nanoclReleasesUrl}/download/${nanoclReleaseTag}`
const nanoclSourceRevision = '9c4ecedb05317ff3801fbcb51554658a9d120d86'
const nanoclChecksums = {
  linux: 'db219cd90fb530106a15e3a8d6c99c7624d861a26f8b0c373a4f4124a8da2d68',
  deb: '4e27a868c9e4ee3ac1ae9baacd12bf2d05ba8b724696946ce1bf0e7b577a591f',
  macos: 'f25238c5ec562ad09a55c9ad6799d4491915c93341045c98770c8c8d271b24f0',
  windows: 'dbc58243e8bc5f5fc12254ac8d778f5564b95208a1aadc9c283af3f7810a4e5f'
}
const nanoclLinuxTarballName = `nanocl_${nanoclLatestBinaryVersion}_linux_amd64.tar.gz`
const nanoclLinuxTarballUrl = `${nanoclDownloadUrl}/${nanoclLinuxTarballName}`
const nanoclDebName = `nanocl_${nanoclLatestBinaryVersion}_amd64.deb`
const nanoclDebUrl = `${nanoclDownloadUrl}/${nanoclDebName}`
const nanoclMacOsTarballName = `nanocl_${nanoclLatestBinaryVersion}_mac_aarch64.tar.gz`
const nanoclMacOsTarballUrl = `${nanoclDownloadUrl}/${nanoclMacOsTarballName}`
const nanoclWindowsTarballName = `nanocl_${nanoclLatestBinaryVersion}_windows_amd64.tar.gz`
const nanoclWindowsTarballUrl = `${nanoclDownloadUrl}/${nanoclWindowsTarballName}`

const vars = {
  nanoclReleaseUrl,
  nanoclSourceRevision,
  nanoclChecksums,
  nanoclMajorVersion,
  ncproxyMajorVersion,
  ncdnsMajorVersion,
  nanoclLatestBinaryVersion,
  nanoclGithubRepository,
  nanoclReleasesUrl,
  nanoclLinuxTarballName,
  nanoclLinuxTarballUrl,
  nanoclDebName,
  nanoclDebUrl,
  nanoclMacOsTarballName,
  nanoclMacOsTarballUrl,
  nanoclWindowsTarballName,
  nanoclWindowsTarballUrl,
};

export default vars;

export {
  nanoclMajorVersion,
  ncproxyMajorVersion,
  ncdnsMajorVersion,
  nanoclLatestBinaryVersion,
  nanoclGithubRepository,
  nanoclReleasesUrl,
  nanoclLinuxTarballName,
  nanoclLinuxTarballUrl,
  nanoclDebName,
  nanoclDebUrl,
  nanoclMacOsTarballName,
  nanoclMacOsTarballUrl,
  nanoclWindowsTarballName,
  nanoclWindowsTarballUrl,
};
