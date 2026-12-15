// Run from the repository root with PostCSS 8, postcss-selector-parser 7 and sharp 0.35.6.
const fs=require('fs'),postcss=require('postcss'),parser=require('postcss-selector-parser'),sharp=require('sharp')
const root='site',html=fs.readFileSync(root+'/index.html','utf8')
const code=[html,...[...html.matchAll(/src="(\/assets\/[^"?]+\.js)/g)].map(m=>fs.readFileSync(root+m[1],'utf8'))].join('\n')
const css=postcss.parse(fs.readFileSync(root+'/assets/edicao/capa.css','utf8'))
// Retain pseudo-class, keyframes and dynamic selectors. Only remove impossible top-level classes.
css.walkRules(rule=>{const selectors=parser().astSync(rule.selector)
const keep=selectors.nodes.filter(sel=>!sel.nodes.some(n=>n.type==='class'&&!code.includes(n.value)&&!/^(is-|has-|js-|rox|lr-privacy|lr-consent|toast|dialog|modal|open|active)/i.test(n.value)))
if(!keep.length)rule.remove();else rule.selector=keep.join(',')})
css.walkAtRules(at=>{if(!at.nodes?.length&&at.name==='media')at.remove()})
fs.writeFileSync(root+'/assets/edicao/capa-organic.css',css.toString())
sharp(root+'/assets/maison/origem.webp').resize(768).webp({quality:83,effort:6}).toFile(root+'/assets/maison/origem-768.webp')
