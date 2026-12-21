# Depois de gerar os slides, copia para _site o compilador C (xcc/) e os
# simuladores (simuladores/) do livro. Os links simbólicos slides/xcc e
# slides/simuladores bastam para o Quarto achar os scripts incluídos nas
# páginas, mas os arquivos carregados depois (o compilador, o worker) não são
# copiados por ele: o Quarto não segue links simbólicos de pastas nos resources.
import glob
import os
import shutil

saida = os.environ.get("QUARTO_PROJECT_OUTPUT_DIR", "_site")
for pasta, padroes in {
    "xcc": ["cc.wasm", "xcc-*.js", "xcc-fs.json", "xcc-editor.css", "LICENSE-xcc"],
    "simuladores": ["*.js", "*.css"],
}.items():
    destino = os.path.join(saida, pasta)
    os.makedirs(destino, exist_ok=True)
    for padrao in padroes:
        for arq in glob.glob(os.path.join("..", pasta, padrao)):
            shutil.copy2(arq, destino)
