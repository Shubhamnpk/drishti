export const CONSTITUTION_READER = '/constitution'
export const CONSTITUTION_PDF = '/documents/nepal-constitution-en-second-amendment.pdf'
export const CONSTITUTION_SOURCE = 'https://lawcommission.gov.np/content/13437/the-constitution-of-nepal/'

export function constitutionHref(kind: 'article' | 'part' | 'schedule', number: number) {
  return `${CONSTITUTION_READER}#${kind}-${number}`
}
