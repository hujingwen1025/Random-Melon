const pips: Record<number, number[][]> = {
  1: [[50,50]],
  2: [[25,25],[75,75]],
  3: [[25,25],[50,50],[75,75]],
  4: [[25,25],[75,25],[25,75],[75,75]],
  5: [[25,25],[75,25],[50,50],[25,75],[75,75]],
  6: [[25,25],[75,25],[25,50],[75,50],[25,75],[75,75]],
};
export default function DiceFaces({rolls,sides=6,compact=false}:{rolls:number[];sides?:number;compact?:boolean}) {
  return <span className={'dice-faces'+(compact?' dice-faces-compact':'')} aria-label={`${rolls.length} dice with ${sides} sides`}>
    {rolls.map((value,index)=><span className="die-face" role="img" aria-label={`Die ${index+1}: ${value} on a ${sides}-sided die`} key={index}>
      <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
        {sides===6 ? <><rect className="die-outline" x="3" y="3" width="94" height="94" rx="16"/>{pips[value]?.map(([x,y],i)=><circle className="die-pip" key={i} cx={x} cy={y} r="8"/>)}</> : <><path className="die-outline" d="M50 3 94 26 94 74 50 97 6 74 6 26Z"/><path className="die-outline" d="M6 26 25 36 75 36 94 26 M6 74 25 64 75 64 94 74 M50 3 25 36 25 64 50 97 M50 3 75 36 75 64 50 97"/><text className="die-number" x="50" y="55" textAnchor="middle" dominantBaseline="middle">{value}</text></>}
      </svg>
    </span>)}
  </span>;
}
