import type { Locale } from './locales.ts'

export const schemaLabels: Record<Locale, string> = { en: 'Schemas', fr: 'Schémas', ru: 'Схемы', ja: 'スキーマ', 'zh-Hans': '模式' }

export const apiSearchLabels: Record<Locale, { placeholder: string; clear: string }> = {
  en: { placeholder: 'Search API…', clear: 'Clear API search' },
  fr: { placeholder: 'Rechercher dans l’API…', clear: 'Effacer la recherche dans l’API' },
  ru: { placeholder: 'Поиск по API…', clear: 'Очистить поиск по API' },
  ja: { placeholder: 'API を検索…', clear: 'API 検索をクリア' },
  'zh-Hans': { placeholder: '搜索 API…', clear: '清空 API 搜索' },
}

const en = {
  noResultsFound: 'No results found', query: 'Query parameters', path: 'Path parameters', body: 'Request body',
  responses: 'Responses', requestSamples: 'Request samples', responseSamples: 'Response samples',
  contentType: 'Content type', example: 'Example', required: 'Required', arrayOf: 'Array of', oneOf: 'One of',
  enum: 'Allowed values', default: 'Default', additional: 'Additional properties', copy: 'Copy', copied: 'Copied',
  copyFailed: 'Copy failed',
  expand: 'Expand', collapse: 'Collapse', expandAll: 'Expand all', collapseAll: 'Collapse all',
  payload: 'Payload', contact: 'Contact', license: 'License', servers: 'Servers', or: 'or',
}
export type ApiLabels = typeof en

export const redocLabels: Record<Locale, ApiLabels> = {
  en,
  fr: {
    noResultsFound: 'Aucun résultat', query: 'Paramètres de requête', path: 'Paramètres de chemin', body: 'Corps de la requête',
    responses: 'Réponses', requestSamples: 'Exemples de requête', responseSamples: 'Exemples de réponse',
    contentType: 'Type de contenu', example: 'Exemple', required: 'Obligatoire', arrayOf: 'Tableau de', oneOf: 'Une option parmi',
    enum: 'Valeurs possibles', default: 'Valeur par défaut', additional: 'Propriétés supplémentaires', copy: 'Copier', copied: 'Copié',
    copyFailed: 'Échec de la copie',
    expand: 'Développer', collapse: 'Réduire', expandAll: 'Tout développer', collapseAll: 'Tout réduire',
    payload: 'Données', contact: 'Contact', license: 'Licence', servers: 'Serveurs', or: 'ou',
  },
  ru: {
    noResultsFound: 'Ничего не найдено', query: 'Параметры запроса', path: 'Параметры пути', body: 'Тело запроса',
    responses: 'Ответы', requestSamples: 'Примеры запросов', responseSamples: 'Примеры ответов',
    contentType: 'Тип содержимого', example: 'Пример', required: 'Обязательно', arrayOf: 'Массив', oneOf: 'Один из вариантов',
    enum: 'Допустимые значения', default: 'По умолчанию', additional: 'Дополнительные свойства', copy: 'Копировать', copied: 'Скопировано',
    copyFailed: 'Ошибка копирования',
    expand: 'Развернуть', collapse: 'Свернуть', expandAll: 'Развернуть всё', collapseAll: 'Свернуть всё',
    payload: 'Данные', contact: 'Контакт', license: 'Лицензия', servers: 'Серверы', or: 'или',
  },
  ja: {
    noResultsFound: '結果が見つかりません', query: 'クエリパラメータ', path: 'パスパラメータ', body: 'リクエスト本文',
    responses: 'レスポンス', requestSamples: 'リクエストの例', responseSamples: 'レスポンスの例',
    contentType: 'コンテンツタイプ', example: '例', required: '必須', arrayOf: '配列の要素型', oneOf: '次のいずれか',
    enum: '許可される値', default: '既定値', additional: '追加のプロパティ', copy: 'コピー', copied: 'コピーしました',
    copyFailed: 'コピーできませんでした',
    expand: '展開', collapse: '折りたたむ', expandAll: 'すべて展開', collapseAll: 'すべて折りたたむ',
    payload: 'ペイロード', contact: '連絡先', license: 'ライセンス', servers: 'サーバー', or: 'または',
  },
  'zh-Hans': {
    noResultsFound: '未找到结果', query: '查询参数', path: '路径参数', body: '请求体',
    responses: '响应', requestSamples: '请求示例', responseSamples: '响应示例',
    contentType: '内容类型', example: '示例', required: '必填', arrayOf: '数组元素类型', oneOf: '任选其一',
    enum: '允许的值', default: '默认值', additional: '附加属性', copy: '复制', copied: '已复制',
    copyFailed: '复制失败',
    expand: '展开', collapse: '收起', expandAll: '全部展开', collapseAll: '全部收起',
    payload: '载荷', contact: '联系方式', license: '许可证', servers: '服务器', or: '或',
  },
}
