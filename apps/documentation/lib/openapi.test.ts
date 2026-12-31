import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import test from 'node:test';
import { parse } from 'yaml';
import { daemonVersions, resolvePointer, schemaSpec, type RedocSpec, type Schema } from './openapi.ts';
import { nanoclLatestBinaryVersion, nanoclMajorVersion, ncdnsMajorVersion, ncproxyMajorVersion } from './vars.ts';
import { prepareRedocSpec } from './redoc-spec.ts';
import { redocLabels } from './redoc-labels.ts';
import { apiModel, embeddedSchema } from './redoc-model.ts';
import { fieldType, resolveSchema } from './redoc-fields.ts';
import { locales } from './locales.ts';
import { createApiIndex, searchApi } from './redoc-search.ts';

const specification = (schemas: Record<string, Schema>): RedocSpec => ({
  openapi: '3.0.3', info: { title: 'Schema test', version: '1' },
  paths: { '/unrelated': { get: { responses: {} } } }, components: { schemas },
});

test('embedded specifications retain transitive, recursive and escaped schema references', () => {
  const spec = specification({
    Root: { type: 'object', properties: { child: { $ref: '#/components/schemas/Child' } } },
    Child: { allOf: [{ $ref: '#/components/schemas/Root' }, { $ref: '#/components/schemas/a~1b~0c/properties/value' }] },
    'a/b~c': { properties: { value: { $ref: '#/components/schemas/Leaf' } } },
    Leaf: { type: 'string' }, Unrelated: { type: 'integer' },
  });
  const subset = schemaSpec(spec, '#/components/schemas/Root');
  assert.deepEqual(Object.keys(subset.components.schemas).sort(), ['Child', 'Leaf', 'Root', 'a/b~c'].sort());
  assert.deepEqual(subset.paths, {});
  assert.equal(subset.openapi, spec.openapi);
  assert.deepEqual(subset.info, spec.info);
  assert.deepEqual(resolvePointer(subset, '#/components/schemas/a~1b~0c/properties/value'), { $ref: '#/components/schemas/Leaf' });
  assert.ok(Object.hasOwn(spec.components.schemas, 'Unrelated'));
});

test('discriminator mappings retain references and schema names', () => {
  const spec = specification({
    Root: { discriminator: { propertyName: 'kind', mapping: { a: '#/components/schemas/A', b: 'B' } } },
    A: { type: 'string' }, B: { type: 'integer' }, Unrelated: { type: 'boolean' },
  });
  assert.deepEqual(Object.keys(schemaSpec(spec, '#/components/schemas/Root').components.schemas).sort(), ['A', 'B', 'Root']);
});

test('missing and unsupported references fail during server-side extraction', () => {
  assert.throws(() => schemaSpec(specification({ Root: { $ref: '#/components/schemas/Missing' } }), '#/components/schemas/Root'), /Missing OpenAPI reference/);
  assert.throws(() => schemaSpec(specification({ Root: { $ref: 'external.yaml#/components/schemas/Other' } }), '#/components/schemas/Root'), /Unsupported OpenAPI schema reference/);
  assert.throws(() => schemaSpec(specification({ Root: { $ref: '#/components/schemas/Root/properties/missing' } }), '#/components/schemas/Root'), /Missing OpenAPI reference/);
  assert.throws(() => schemaSpec(specification({}), '#/paths/unrelated'), /Unsupported OpenAPI schema reference/);
});

test('description links still target omitted schemas in the full API reference', () => {
  const spec = specification({
    Root: { type: 'string', description: 'See [Other](Other).' },
    Other: { type: 'integer' },
  });
  const subset = schemaSpec(prepareRedocSpec(spec, '/open-source/nanocl/references/api'), '#/components/schemas/Root');
  assert.equal(subset.components.schemas.Root.description, 'See [Other](/open-source/nanocl/references/api#schema/Other).');
  assert.deepEqual(Object.keys(subset.components.schemas), ['Root']);
});

test('the default API matches the CLI release and the operations used in the guides', () => {
  const [version] = daemonVersions;
  assert.equal(version, nanoclMajorVersion);
  const spec = parse(readFileSync(new URL(`../public/specs/nanocld/${version}.yaml`, import.meta.url), 'utf8'));
  assert.equal(spec.info.version, `v${nanoclLatestBinaryVersion}`);
  assert.ok(spec.paths['/_ping'].head.responses['202']);
  assert.equal(spec.paths['/version'].get.operationId, 'get_version');
  assert.equal(spec.paths['/cargoes/{key}/resize'].post.operationId, 'resize_cargo');
  assert.equal(spec.paths['/jobs/{name}/resize'].post.operationId, 'resize_job');
  assert.equal(spec.paths['/jobs/{name}/runs'].get.operationId, 'list_job_runs');
  assert.equal(spec.paths['/vms/{key}/resize'].post.operationId, 'resize_vm');
  assert.equal(spec.paths['/vms/{key}/resources'].get.operationId, 'vm_resources');
  assert.ok(spec.components.schemas.VmHostConfig.properties.MaxMemory);
  assert.ok(spec.components.schemas.JobPartial.properties.Containers);
});

test('Statefile examples use their own workload and controller schemas', () => {
  const specifications = new Map([nanoclMajorVersion, '0.18'].map(version => {
    const spec: RedocSpec = parse(readFileSync(new URL(`../public/specs/nanocld/${version}.yaml`, import.meta.url), 'utf8'));
    return [version, spec.components.schemas];
  }));
  const app = new URL('../', import.meta.url);
  const examples = globSync(['examples/**/*.yml', 'content/{open-source/nanocl,guides}/**/*.mdx'], {
    cwd: app, exclude: ['examples/advanced/context.yml'],
  });
  const tested = new Set<string>();
  for (const file of examples) {
    const version = file.startsWith('content/open-source/nanocl/0.18/') ? '0.18' : nanoclMajorVersion;
    const schemas = specifications.get(version)!;
    const source = readFileSync(new URL(file, app), 'utf8');
    const documents = file.endsWith('.yml') ? [source] :
      [...source.matchAll(/^```ya?ml[^\n]*\n(ApiVersion:[\s\S]*?)^```/gm)].map(match => match[1]);
    const check = (type: string, value: Record<string, unknown>) => {
      const schema = schemas[type];
      for (const key of schema.required ?? []) {
        assert.ok(Object.hasOwn(value, key), `${file}: ${type} requires ${key}`);
      }
      if (schema.additionalProperties === false && schema.properties) {
        for (const key of Object.keys(value)) {
          assert.ok(Object.hasOwn(schema.properties, key), `${file}: unknown ${type} field ${key}`);
        }
      }
    };
    for (const document of documents) {
      const state = parse(document
        .replaceAll('$NANOCL_VERSION', `v${nanoclMajorVersion}`)
        .replaceAll('$NCPROXY_VERSION', `v${ncproxyMajorVersion}`)
        .replaceAll('$NCDNS_VERSION', `v${ncdnsMajorVersion}`));
      check('Statefile', state);
      assert.equal(state.ApiVersion, `v${version}`, file);
      for (const cargo of state.Cargoes ?? []) {
        check('CargoSpec', cargo);
        assert.ok(cargo.Containers.length, file);
        const containers = [...cargo.Containers, ...(cargo.InitContainers ?? [])];
        assert.equal(new Set(containers.map(container => container.Name)).size, containers.length, file);
        for (const container of containers) {
          check('ContainerSpec', container);
          if (container.HostConfig) check('ContainerSpecHostConfig', container.HostConfig);
          if (container.Healthcheck) check('ContainerSpecHealthConfig', container.Healthcheck);
          if (container.ImagePullPolicy) {
            assert.ok(schemas.ImagePullPolicy.enum?.includes(container.ImagePullPolicy), file);
          }
        }
      }
      for (const vm of state.VirtualMachines ?? []) {
        check('VmSpecPartial', vm);
        if (vm.HostConfig) check('VmHostConfig', vm.HostConfig);
      }
      for (const job of state.Jobs ?? []) check('JobPartial', job);
      for (const secret of state.Secrets ?? []) {
        check('SecretPartial', secret);
        if (secret.Kind === 'nanocl.io/env') {
          // SecretPartial.Data is generic. The daemon decodes an environment secret as SecretEnv.
          assert.equal(schemas.SecretEnv.type, 'array');
          assert.ok(Array.isArray(secret.Data) && secret.Data.length > 0, file);
          for (const entry of secret.Data) {
            assert.equal(typeof entry, 'string', file);
            assert.match(entry, /^[^=]+=/, file);
          }
        }
      }
      for (const resource of state.Resources ?? []) {
        check('ResourcePartial', resource);
        if (resource.Kind.startsWith('ncdns.io/rule/')) {
          assert.equal(resource.Kind, `ncdns.io/rule/v${ncdnsMajorVersion}`, file);
          check('ResourceDnsRule', resource.Data);
          for (const entry of resource.Data.Entries) check('DnsEntry', entry);
        }
        if (resource.Kind.startsWith('ncproxy.io/rule/')) {
          assert.equal(resource.Kind, `ncproxy.io/rule/v${ncproxyMajorVersion}`, file);
          check('ResourceProxyRule', resource.Data);
          for (const rule of resource.Data.Rules) {
            check(rule.Protocol ? 'ProxyRuleStream' : 'ProxyRuleHttp', rule);
            for (const location of rule.Locations ?? []) check('ProxyHttpLocation', location);
          }
        }
      }
      tested.add(version);
    }
  }
  assert.deepEqual(tested, new Set(specifications.keys()), 'Missing versioned Statefile examples');
});

test('all current embedded schemas produce smaller payloads with resolvable references', () => {
  const spec = parse(readFileSync(new URL(`../public/specs/nanocld/${nanoclMajorVersion}.yaml`, import.meta.url), 'utf8'));
  const prepared = prepareRedocSpec(spec, `/open-source/nanocl/references/api/v${nanoclMajorVersion}`);
  const fullBytes = Buffer.byteLength(JSON.stringify(prepared));
  for (const name of ['Statefile', 'ProxySslConfig', 'VmSpecPartial', 'CargoSpec', 'JobPartial', 'ResourceProxyRule', 'ResourceDnsRule']) {
    const subset = schemaSpec(prepared, `#/components/schemas/${name}`);
    const serialized = JSON.stringify(subset);
    assert.ok(Buffer.byteLength(serialized) < fullBytes / 2, `${name} should omit unrelated API content`);
    for (const reference of serialized.matchAll(/"\$ref":"([^"]+)"/g)) resolvePointer(subset, reference[1]);
  }
});

test('Redoc separates localized array prefixes from item types', () => {
  for (const locale of locales) {
    for (const items of [{ type: 'string' }, { type: 'array', items: { type: 'string' } }]) {
      assert.match(fieldType({ type: 'array', items }, redocLabels[locale]), /\sstring$/, locale);
    }
  }
});

test('schema resolution merges allOf fields and stops cycles without expanding nested objects', () => {
  const parent = { properties: { id: { type: 'integer' } }, required: ['id'] };
  const child = { allOf: [{ $ref: '#/parent' }, { required: ['name'], properties: { name: { type: 'string' } } }] };
  const schemas = { parent, child, recursive: { $ref: '#/recursive' } };
  const merged = resolveSchema({ $ref: '#/child', description: 'Override' }, schemas);
  assert.deepEqual(Object.keys(merged.properties ?? {}), ['id', 'name']);
  assert.deepEqual(merged.required, ['id', 'name']);
  assert.equal(merged.description, 'Override');
  assert.equal(resolveSchema({ $ref: '#/recursive' }, schemas).title, 'recursive');
});

test('Redoc prepares embedded fields with optional examples', async () => {
  const spec = specification({ Item: { type: 'object', properties: { id: { type: 'integer', example: 123 } } } });
  const ptr = '#/components/schemas/Item';
  const small = schemaSpec(spec, ptr);
  const model = await embeddedSchema(small, ptr, 'en');
  assert.equal(model.example, undefined);
  assert.deepEqual(model.schemas[model.schemaId].properties, spec.components.schemas.Item.properties);
  const withExample = await embeddedSchema(small, ptr, 'fr', true);
  assert.deepEqual(JSON.parse(withExample.example!), { id: 123 });
});

test('translated API descriptions stay serializable across the server and client boundary', async () => {
  const spec = specification({});
  const description = 'Le réseau `privé` est prêt.';
  spec.paths['/unrelated'].get = {
    tags: ['Réseaux'], operationId: 'inspect_network',
    parameters: [{ name: 'nom', in: 'query', description, schema: { type: 'string' } }],
    responses: { '200': { description } },
  };
  const model = await apiModel(spec, 'fr');
  const operation = model.entries.find(item => item.type === 'operation');
  assert.equal(operation?.parameters[0].description, description);
  assert.equal(operation?.responses[0].description, description);
  assert.deepEqual(structuredClone(model), model);
});

test('API search opens the menu target for every published operation and schema', async () => {
  for (const version of daemonVersions) {
    const spec: RedocSpec = parse(readFileSync(new URL(`../public/specs/nanocld/${version}.yaml`, import.meta.url), 'utf8'));
    const model = await apiModel(prepareRedocSpec(spec));
    // Server-to-client props must contain data, not Redoc's Markdoc classes.
    assert.ok(isDeepStrictEqual(model, structuredClone(model)), `Non-serializable ${version} API data`);
    const index = createApiIndex(model);
    const operations = model.entries.filter(item => item.type === 'operation');
    const ids = Object.values(spec.paths).flatMap(path => Object.values(path)
      .flatMap(op => op && typeof op === 'object' && 'operationId' in op ? [op.operationId] : []));
    assert.deepEqual(operations.map(item => item.operationId).sort(), ids.sort(), version);
    assert.deepEqual(model.entries.filter(item => item.type === 'schema').map(item => item.name).sort(),
      Object.keys(spec.components.schemas).sort(), version);
    assert.equal(new Set(model.entries.map(item => item.id)).size, model.entries.length, `Duplicate IDs in ${version}`);
    for (const operation of operations) {
      assert.equal(searchApi(index, operation.operationId)[0], operation, `${version} ${operation.operationId}`);
      for (const param of operation.parameters) assert.ok(model.schemas[param.schemaId], param.schemaId);
      for (const content of [operation.request, ...operation.responses.map(response => response.mediaTypeContent)]) {
        for (const { schemaId } of Object.values(content ?? {})) {
          if (schemaId) assert.ok(model.examples[schemaId], schemaId);
        }
      }
    }
    // The v0.18 schema puts null first in NetworkMode.oneOf.
    if (version === '0.18') {
      const cargo = JSON.parse(model.examples['components/schemas/CargoSpec']);
      assert.equal(cargo.NetworkMode, null);
      assert.equal(model.schemas['components/schemas/CargoSpec'].properties?.NetworkMode.example, undefined);
    }
    if (version === '0.18' || version === nanoclMajorVersion) {
      for (const query of ['LIST_CARGO', 'list cargo', ' GET /cargoes ', '/cargoes']) {
        assert.equal(searchApi(index, query)[0].id, 'tag/Cargoes/operation/list_cargo', query);
      }
      assert.equal(searchApi(index, 'post /cargoes')[0].id, 'tag/Cargoes/operation/create_cargo');
      assert.deepEqual(searchApi(index, 'create_cargo').map(item => item.id), ['tag/Cargoes/operation/create_cargo']);
      assert.equal(searchApi(index, 'cargospec')[0].id, 'schema/CargoSpec');
      assert.ok(searchApi(index, 'healthcheck').some(item => item.id === 'schema/ContainerSpec'));
      assert.deepEqual(searchApi(index, '[]+(*'), []);
      assert.deepEqual(searchApi(index, 'unknown_operation_zzz'), []);
    }
  }
});

test('API search matches non-Latin text and accents in summaries, descriptions and groups', async () => {
  const spec = specification({});
  spec.paths['/unrelated'].get = {
    operationId: 'inspect_service', summary: '检查服务', description: 'Проверить сервис', tags: ['Réseaux'], responses: {},
  };
  const index = createApiIndex(await apiModel(spec));
  assert.equal(searchApi(index, 'reseaux')[0].name, 'Réseaux');
  for (const query of ['检查', 'СЕРВИС']) {
    assert.equal(searchApi(index, query)[0].id, 'tag/Réseaux/operation/inspect_service');
  }
});
