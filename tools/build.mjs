// node tools/build.mjs [--dev]  bundles src/main.js into game.js
import*as esbuild from'esbuild';const dev=process.argv.includes('--dev');await esbuild.build({entryPoints:['src/main.js'],outfile:'game.js',bundle:true,format:'esm',target:'es2022',loader:{'.css':'text'},minify:!dev,legalComments:'none',logLevel:'warning'});
