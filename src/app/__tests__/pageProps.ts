/**
 * The props that Next.js gives a page: its route parameters and its search
 * parameters, each as a promise. The route tests pass no search parameters.
 */
export function pageProps<Params>(params: Params) {
  return { params: Promise.resolve(params), searchParams: Promise.resolve({}) }
}
