
import fs from "node:fs";
import path from "node:path";

// Read the spec file
const specFile = process.argv[2] || "spec.json";
const specContent = fs.readFileSync(specFile, 'utf8');
const spec = JSON.parse(specContent);
fs.mkdirSync("src/pages",{recursive:true});

const routes = [];
for (const p of spec.pages || []){
  // Proper component naming: capitalize first letter, handle special cases
  const name = p.slug === "home" ? "Home" : 
               p.slug.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('');
  
  // Proper file naming: lowercase for consistency
  const fileName = p.slug.toLowerCase();
  
  // Route path: home maps to "/", others keep their slug
  const routePath = p.slug === "home" ? "/" : `/${p.slug}`;
  
  routes.push({ 
    slug: p.slug, 
    name, 
    fileName,
    routePath,
    sections: p.sections || [] 
  });

  const imports = new Set();
  const body = [];
  for (const s of p.sections || []){
    if (!s.id) continue; // Use 'id' instead of 'variant'
    imports.add(`import ${s.id} from "@/sections/${s.id}";`);
    const props = JSON.stringify(s.props || {}, null, 2).replace(/"([^"]+)":/g, "$1:");
    body.push(`<${s.id} {...${props}} />`);
  }
  
  const code = `/* Generated from SiteSpec */
${[...imports].join("\n")}

export default function ${name}() {
  return (
    <main>
${body.map(x=>"      "+x).join("\n")}
    </main>
  );
}
`;
  fs.writeFileSync(path.join("src","pages",`${fileName}.tsx`), code);
}

// routes file
const routesCode = `import type { RouteObject } from "react-router-dom";
${routes.map(r=>`import ${r.name} from "./pages/${r.fileName}";`).join("\n")}

const routes: RouteObject[] = [
${routes.map(r=>`  { path: "${r.routePath}", element: <${r.name} /> },`).join("\n")}
];
export default routes;
`;
fs.writeFileSync("src/app-routes.tsx", routesCode);
console.log("Applied SiteSpec → pages/routes");
