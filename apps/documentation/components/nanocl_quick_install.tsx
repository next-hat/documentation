import { translate } from '@/lib/translate'
import type { Locale } from '@/lib/locales'
import { useMDXComponents as getMDXComponents } from 'nextra-theme-docs';
import vars from '@/lib/vars'
import Terminal from './terminal';

const { h2: Heading, p: Paragraph } = getMDXComponents();

export default function QuickInstall({ locale = 'en', platform }: { locale?: Locale; platform: 'linux' | 'macos' }) {
  const t = (text: string) => translate(locale, text)
  const name = platform === 'linux' ? vars.nanoclLinuxTarballName : vars.nanoclMacOsTarballName
  const url = platform === 'linux' ? vars.nanoclLinuxTarballUrl : vars.nanoclMacOsTarballUrl
  const verify = platform === 'linux' ? 'sha256sum -c -' : 'shasum -a 256 -c -'
  return (
    <>
      <Heading id="quick-install">{t("Quick install")}</Heading>
      <Paragraph>{t('Start in an empty directory. Verify the archive before extraction. This adds the CLI to the current shell only.')}</Paragraph>
      <Terminal language="sh" filename="sh">
        {`curl -fLO ${url} &&
echo "${vars.nanoclChecksums[platform]}  ${name}" | ${verify} &&
tar -xzf ${name} &&
export PATH="$PWD/bin:$PATH" &&
nanocl --version`}
      </Terminal>
    </>
  );
}
