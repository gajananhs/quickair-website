import articles from './generated/articles.json'

/** One article with its full body. Import this only where the body is shown (the article page); lists use about.js. */
export const getArticle = (slug) => articles.find((a) => a.slug === slug)
