import*as esbuild from'esbuild';const dev=process.argv.includes('--dev');const o={bundle:true,format:'esm',target:'es2022',loader:{'.css':'text'},minify:!dev,sourcemap:false,legalComments:'none',logLevel:'warning'};
if(dev)await esbuild.build({...o,entryPoints:['src/dev.js'],outfile:'/tmp/w/dev.js'});else{await esbuild.build({...o,entryPoints:['src/main.js'],outfile:'game.js'})}
