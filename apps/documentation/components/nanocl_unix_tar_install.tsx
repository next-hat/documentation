import { translate } from '@/lib/translate'
import type { Locale } from '@/lib/locales'
import { useMDXComponents as getMDXComponents } from 'nextra-theme-docs';
import Terminal from './terminal';
import DirTree from './dir_tree';

const { p: Paragraph } = getMDXComponents();

export default function UnixTarInstall({ locale = 'en' }: { locale?: Locale }) {
  const t = (text: string) => translate(locale, text);
  return (
    <>
      <Paragraph>{t('For a system-wide installation, use the verified files extracted above. Check for an existing installation first.')}</Paragraph>
      <Paragraph>{t("Extracted directory layout:")}</Paragraph>
      <DirTree variant="unix" />
      <Paragraph>{t("Install the nanocl binary and its manual pages.")}</Paragraph>
      <Terminal language="sh" filename="sh">
        {'sudo mkdir -p /usr/local/bin /usr/local/share/man/man1\nsudo install -m 755 ./bin/nanocl /usr/local/bin/nanocl\nsudo install -m 644 ./share/man/man1/* /usr/local/share/man/man1/'}
      </Terminal>
    </>
  );
}
