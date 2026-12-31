import { translate, translateSpec } from '@/lib/translate';
import { localePath, type Locale } from '@/lib/locales';
import { embeddedSchema } from '../lib/redoc-model';
import { readDaemonSpec, schemaSpec } from '../lib/openapi';
import { prepareRedocSpec } from '../lib/redoc-spec';
import { nanoclMajorVersion } from '../lib/vars';
import { apiRoute } from '../lib/documentation-routes';
import RedocSchema from './redoc-schema';

export default async function ApiSchema({ pointer, version = nanoclMajorVersion, example = false, locale = 'en' }: { pointer: string; version?: string; example?: boolean; locale?: Locale }) {
  const spec = translateSpec(readDaemonSpec(version), locale);
  // Resolve description links against all schema names before reducing the payload.
  const prepared = prepareRedocSpec(spec, localePath(apiRoute(version), locale), translate(locale, 'Discriminator field:'));

  const model = await embeddedSchema(schemaSpec(prepared, pointer), pointer, locale, example);
  return <RedocSchema {...model} pointer={pointer} locale={locale} />;
}
