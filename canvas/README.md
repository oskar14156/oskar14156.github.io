# /canvas/ — moved

The Charity Canvas preview moved to https://canvas.montevier.com (its own Cloudflare worker,
`oskarpolster-millionpixels`, built from ~/development/websites/millionpixels).

These files only redirect the old addresses, keeping query strings such as `?x=500&y=500&z=4`.
They are `noindex` and canonical to the new address, so they drop out of the sitemap.
