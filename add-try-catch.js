const { Project, SyntaxKind } = require('ts-morph');
const path = require('path');

const project = new Project();
project.addSourceFilesAtPaths("src/**/*.ts");

const filesToIgnore = [".module.ts", ".entity.ts", ".dto.ts", "main.ts", ".strategy.ts", ".guard.ts"];

for (const sourceFile of project.getSourceFiles()) {
  if (filesToIgnore.some(ext => sourceFile.getFilePath().endsWith(ext))) continue;

  let modified = false;

  for (const classDec of sourceFile.getClasses()) {
    for (const method of classDec.getMethods()) {
      if (method.isAbstract()) continue;

      const body = method.getBody();
      if (!body) continue;

      const statements = body.getStatements();
      
      // If already has 1 statement which is TryStatement, ignore
      if (statements.length === 1 && statements[0].getKind() === SyntaxKind.TryStatement) {
        continue;
      }
      
      if (statements.length === 0) continue;

      // Get the full formatted text of what's inside the block
      const innerText = statements.map(s => s.getFullText()).join('');

      const newBodyText = `try {\n${innerText}\n} catch (error) {\n  console.error(error);\n  throw error;\n}`;

      method.setBodyText(newBodyText);
      modified = true;
    }
  }

  if (modified) {
    sourceFile.formatText();
  }
}

project.saveSync();
console.log("Done adding try-catch to all service/controller methods in the project!");
