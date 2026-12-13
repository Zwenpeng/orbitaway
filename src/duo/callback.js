const query = new URLSearchParams(location.search)
history.replaceState(null, '', '/oauth/github')
window.opener?.postMessage({ state: query.get('state'), code: query.get('code') }, location.origin)
window.close()
