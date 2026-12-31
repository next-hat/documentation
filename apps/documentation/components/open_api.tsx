import { translate, translateSpec } from '@/lib/translate';
import { localePath, type Locale } from '@/lib/locales';
import { daemonVersions, readDaemonSpec } from '../lib/openapi';
import { nanoclMajorVersion } from '../lib/vars';
import { apiRoute } from '../lib/documentation-routes';
import { apiModel } from '../lib/redoc-model';
import { prepareRedocSpec } from '../lib/redoc-spec';
import RedocViewer from './redoc-viewer';
import './open_api.css';

export default async function OpenApi({ version, locale = 'en' }: { version: string; locale?: Locale }) {
  const t = (text: string) => translate(locale, text);
  const spec = translateSpec(readDaemonSpec(version), locale);
  const model = await apiModel(prepareRedocSpec(spec, '', t('Discriminator field:')), locale);
  const operationCount = model.entries.filter(item => item.type === 'operation').length;
  const specUrl = `/specs/nanocld/${version}.yaml`;
  return <div className="api-reference">
    <nav className="api-versions" aria-label={t('Daemon API version')}>
      <span>{t('Daemon API version')}</span>
      {daemonVersions.map((item) => <a href={localePath(apiRoute(item), locale)} aria-current={item === version ? 'page' : undefined} key={item}>v{item}{item === nanoclMajorVersion ? ` · ${t('Stable')}` : ''}</a>)}
    </nav>
    <div className="api-reference-toolbar">
      <p className="api-spec-meta">{operationCount} {t('operations')} · {Object.keys(spec.components?.schemas || {}).length} {t('schemas')} · {t('specification')} {spec.info.version}</p>
      <a href={specUrl} download>{t('Download OpenAPI YAML ↗')}</a>
    </div>
    <RedocViewer model={model} version={version} locale={locale} />
  </div>;
}
