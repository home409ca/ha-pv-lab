// Shared by the app and the separately served HA card. Compare displayed cents, not hidden fractions.
export const allGrid=(energy,imported)=>Number.isFinite(energy)&&energy>0&&Number.isFinite(imported)&&Math.abs(energy-imported)<=Math.max(1e-6,energy*.00005);
const cents=n=>Number.isFinite(n)?Math.round((n+1e-10)*100):null;
export function preferredCheapGridPlan(rows){
 const first=rows[0];if(!first?.complete||!allGrid(first.energy,first.imported)||cents(first.cost)===null||cents(first.stress)===null)return first?.plan||null;
 const matches=rows.filter(r=>r.complete&&r.cheap&&allGrid(r.energy,r.imported)&&Math.abs(r.energy-first.energy)<=1e-6&&cents(r.cost)===cents(first.cost)&&cents(r.stress)===cents(first.stress)&&Number.isFinite(r.start)&&r.start<=first.start);
 return matches.sort((a,b)=>a.start-b.start)[0]?.plan||first.plan;
}

// Extra surplus has no priority over an earlier start once every active five-minute
// interval is covered even in the existing low-PV / high-house scenario.
export const sufficientPower=p=>Number.isFinite(p?.stressPeakImportW)&&p.stressPeakImportW<=1e-6;
export function comparePlanPreference(a,b,cheapest,tolerance=.05){
 const rounded=v=>Math.round(v*1e8),eligible=p=>rounded(p.cost)<=rounded(cheapest+tolerance),ae=eligible(a),be=eligible(b);
 if(ae!==be)return ae?-1:1;
 if(ae){const safeA=sufficientPower(a),safeB=sufficientPower(b);if(safeA!==safeB)return safeA?-1:1;if(safeA)return cents(a.cost)-cents(b.cost)||a.start-b.start||rounded(a.pessimisticCost)-rounded(b.pessimisticCost)||rounded(a.cost)-rounded(b.cost)||rounded(b.surplusKWh)-rounded(a.surplusKWh);}
 return (ae?rounded(b.surplusKWh)-rounded(a.surplusKWh)||rounded(a.pessimisticCost)-rounded(b.pessimisticCost):0)||rounded(a.cost)-rounded(b.cost)||rounded(b.surplusKWh)-rounded(a.surplusKWh)||rounded(a.additionalImportKWh??0)-rounded(b.additionalImportKWh??0)||a.start-b.start;
}
