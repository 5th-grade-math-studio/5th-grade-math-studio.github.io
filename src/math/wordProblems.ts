export interface WordProblemContext {
  scenario: string;
  cluePhrases: string[];
  clueReason: string;
  category: string;
}

export type WordProblemSpec =
  | { kind: 'box-division'; dividend: number; divisor: number }
  | { kind: 'whole-multiply'; a: number; b: number }
  | { kind: 'fractions-division'; sub: 'fair-share'; a: number; b: number }
  | { kind: 'fractions-division'; sub: 'whole-frac'; w: number; n: number; d: number }
  | { kind: 'fractions-ops'; sub: 'area'; aLabel: string; bLabel: string }
  | { kind: 'fractions-ops'; sub: 'scaling'; startValue: string; factorLabel: string }
  | { kind: 'fractions-ops'; sub: 'unit-div'; divKind: 'whole-by-unit' | 'unit-by-whole'; whole: number; unitDen: number }
  | { kind: 'powers-of-ten'; sub: 'exponents'; input: string; op: 'mul' | 'div'; exp: number; powerSymbol: string }
  | { kind: 'powers-of-ten'; sub: 'metric'; value: string; fromUnit: string; toUnit: string; op: 'mul' | 'div'; exp: number }
  | { kind: 'coordinate-plane'; sub: 'plot'; x: number; y: number }
  | { kind: 'coordinate-plane'; sub: 'shapes'; shapeName: string; missingLabel: string }
  | { kind: 'coordinate-plane'; sub: 'patterns'; ruleLabel: string; ruleX: string; ruleY: string }
  | { kind: 'volume'; l: number; w: number; h: number; isComposite?: boolean; secondLabel?: string }
  | { kind: 'decimals-add-sub'; op: 'add' | 'sub'; a: string; b: string }
  | { kind: 'decimals-multiply'; a: string; b: string }
  | { kind: 'decimals-divide'; dividend: string; divisor: string };

const SUPERSCRIPTS = ['⁰', '¹', '²', '³', '⁴', '⁵'];

function fmtInt(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

function powerValueStr(exp: number): string {
  const e = Math.max(1, Math.min(5, Math.round(exp)));
  return (10 ** e).toLocaleString('en-US');
}

export function buildWordProblem(spec: WordProblemSpec): WordProblemContext {
  switch (spec.kind) {
    case 'box-division': {
      const a = fmtInt(spec.dividend);
      const b = fmtInt(spec.divisor);
      return {
        category: 'Equal Groups',
        scenario: `A school library is packing ${a} books into crates. Each crate holds ${b} books. How many full crates can they pack, and how many books are left over?`,
        cluePhrases: [`${a} books`, `Each crate holds ${b} books`, 'How many full crates'],
        clueReason: `Splitting ${a} total items into equal groups of ${b} means divide: ${a} ÷ ${b}. Any leftover is the remainder.`,
      };
    }

    case 'whole-multiply': {
      const a = fmtInt(spec.a);
      const b = fmtInt(spec.b);
      return {
        category: 'Arrays & Area',
        scenario: `A community garden has ${a} rows of planters with ${b} seedlings in each row. How many seedlings are planted in all?`,
        cluePhrases: [`${a} rows`, `${b} seedlings in each row`, 'in all'],
        clueReason: `Equal rows × items in each row gives the total: ${a} × ${b}.`,
      };
    }

    case 'fractions-division': {
      if (spec.sub === 'fair-share') {
        return {
          category: 'Fair Share',
          scenario: `${spec.a} giant sub sandwiches are shared equally among ${spec.b} teammates after soccer practice. How much sandwich does each teammate get?`,
          cluePhrases: [`${spec.a} giant sub sandwiches`, `shared equally among ${spec.b} teammates`, 'each teammate get'],
          clueReason: `Sharing ${spec.a} wholes equally among ${spec.b} people equals ${spec.a} ÷ ${spec.b} = ${spec.a}/${spec.b}.`,
        };
      }
      return {
        category: 'Repeated Groups',
        scenario: `Each batch of trail mix uses ${spec.n}/${spec.d} cup of dried mango. A camper makes ${spec.w} batches for a weekend hike. How many cups of dried mango are needed altogether?`,
        cluePhrases: [`Each batch`, `${spec.n}/${spec.d} cup`, `${spec.w} batches`, 'altogether'],
        clueReason: `${spec.w} equal groups of ${spec.n}/${spec.d} means multiply: ${spec.w} × ${spec.n}/${spec.d}.`,
      };
    }

    case 'fractions-ops': {
      if (spec.sub === 'area') {
        return {
          category: 'Fractional Area',
          scenario: `A rectangular painting canvas is ${spec.aLabel} yard wide and ${spec.bLabel} yard tall. What is the area of the canvas in square yards?`,
          cluePhrases: [`${spec.aLabel} yard wide`, `${spec.bLabel} yard tall`, 'area'],
          clueReason: `Area of a rectangle = width × height, so multiply ${spec.aLabel} × ${spec.bLabel}.`,
        };
      }
      if (spec.sub === 'scaling') {
        return {
          category: 'Scaling & Comparison',
          scenario: `A bike trail is ${spec.startValue} miles long. Maya plans to ride ${spec.factorLabel} of the trail today. Without calculating, is her ride shorter than, equal to, or longer than ${spec.startValue} miles?`,
          cluePhrases: [`${spec.startValue} miles`, `${spec.factorLabel} of the trail`, 'shorter than, equal to, or longer than'],
          clueReason: `Multiplying ${spec.startValue} by a fraction less than 1 shrinks it, equal to 1 keeps it the same, and greater than 1 stretches it.`,
        };
      }
      if (spec.divKind === 'whole-by-unit') {
        return {
          category: 'Measuring Pieces',
          scenario: `A baker has ${spec.whole} cups of frosting and puts 1/${spec.unitDen} cup on every cupcake. How many cupcakes can the baker frost?`,
          cluePhrases: [`${spec.whole} cups`, `1/${spec.unitDen} cup on every cupcake`, 'How many cupcakes'],
          clueReason: `Finding how many 1/${spec.unitDen} scoops fit inside ${spec.whole} cups means divide: ${spec.whole} ÷ 1/${spec.unitDen}.`,
        };
      }
      return {
        category: 'Sharing a Fraction',
        scenario: `Only 1/${spec.unitDen} of a pan of cornbread is left. ${spec.whole} siblings share that leftover piece equally. What fraction of the whole pan does each sibling get?`,
        cluePhrases: [`1/${spec.unitDen} of a pan`, `${spec.whole} siblings share`, 'equally'],
        clueReason: `Sharing 1/${spec.unitDen} equally among ${spec.whole} people means divide: 1/${spec.unitDen} ÷ ${spec.whole}.`,
      };
    }

    case 'powers-of-ten': {
      if (spec.sub === 'exponents') {
        const expVal = powerValueStr(spec.exp);
        if (spec.op === 'mul') {
          return {
            category: 'Place-Value Scaling',
            scenario: `A science museum display enlarges a ${spec.input} millimeter fossil model by a factor of ${spec.powerSymbol} (${expVal}). How long is the enlarged model?`,
            cluePhrases: [`${spec.input} millimeter`, `enlarges`, `factor of ${spec.powerSymbol}`],
            clueReason: `Enlarging by ${spec.powerSymbol} means multiply by 10${SUPERSCRIPTS[spec.exp]} (${expVal}) — shift every digit ${spec.exp} place${spec.exp === 1 ? '' : 's'} LEFT.`,
          };
        }
        return {
          category: 'Place-Value Scaling',
          scenario: `A robotics club splits ${spec.input} grams of clay evenly among ${spec.powerSymbol} (${expVal}) tiny test trays. How many grams go in each tray?`,
          cluePhrases: [`${spec.input} grams`, `splits`, `evenly among ${spec.powerSymbol}`],
          clueReason: `Splitting evenly into ${spec.powerSymbol} (${expVal}) groups means divide — shift every digit ${spec.exp} place${spec.exp === 1 ? '' : 's'} RIGHT.`,
        };
      }
      const actionWord = spec.op === 'mul' ? 'bigger to smaller' : 'smaller to larger';
      return {
        category: 'Metric Conversion',
        scenario: `During track practice, Elena records a measurement of ${spec.value} ${spec.fromUnit}. Her coach needs it converted into ${spec.toUnit}. How many ${spec.toUnit} is that?`,
        cluePhrases: [`${spec.value} ${spec.fromUnit}`, `converted into ${spec.toUnit}`],
        clueReason: `Converting ${actionWord} units (${spec.fromUnit} → ${spec.toUnit}) uses ${spec.op === 'mul' ? '×' : '÷'} 10${SUPERSCRIPTS[spec.exp]} (${powerValueStr(spec.exp)}).`,
      };
    }

    case 'coordinate-plane': {
      if (spec.sub === 'plot') {
        return {
          category: 'Map Navigation',
          scenario: `On a neighborhood park map, the entrance is at (0, 0). The new splash pad is located at (${spec.x}, ${spec.y}). Start at the entrance and plot where the splash pad goes.`,
          cluePhrases: [`entrance is at (0, 0)`, `(${spec.x}, ${spec.y})`],
          clueReason: `Always move RIGHT ${spec.x} units along the x-axis first, then UP ${spec.y} units along the y-axis.`,
        };
      }
      if (spec.sub === 'shapes') {
        return {
          category: 'Park Design',
          scenario: `An architect is laying out a ${spec.shapeName.toLowerCase()}-shaped flower bed on a coordinate grid, and marker ${spec.missingLabel} got lost. Use the other corners to find the exact spot for vertex ${spec.missingLabel}.`,
          cluePhrases: [`${spec.shapeName.toLowerCase()}-shaped`, `vertex ${spec.missingLabel}`],
          clueReason: `Use the opposite/matching side lengths and alignment of the ${spec.shapeName.toLowerCase()} to locate corner ${spec.missingLabel}.`,
        };
      }
      return {
        category: 'Growing Patterns',
        scenario: `A plant grows across days following the coordinate pattern "${spec.ruleLabel}" (x rule: ${spec.ruleX}; y rule: ${spec.ruleY}). Predict the next ordered pair on the graph!`,
        cluePhrases: [`"${spec.ruleLabel}"`, `x rule: ${spec.ruleX}`, `y rule: ${spec.ruleY}`],
        clueReason: `Apply the x rule to the last x-value and the y rule to the last y-value to find the next (x, y) point.`,
      };
    }

    case 'volume': {
      const dims = `${spec.l} × ${spec.w} × ${spec.h}`;
      if (spec.isComposite && spec.secondLabel) {
        return {
          category: 'Shipping & Packing',
          scenario: `A museum builder glues two block displays together: Prism A (${dims}) and Prism B (${spec.secondLabel}). How many 1-unit cubes fit inside the entire L-shaped display?`,
          cluePhrases: [`Prism A (${dims})`, `Prism B (${spec.secondLabel})`, 'entire L-shaped display'],
          clueReason: `Find the volume of each rectangular prism separately, then ADD them together.`,
        };
      }
      return {
        category: 'Packing Unit Cubes',
        scenario: `A toy maker fills a rectangular box that is ${spec.l} units long, ${spec.w} units wide, and ${spec.h} units tall with 1-unit wooden cubes. How many cubes fill the box completely?`,
        cluePhrases: [`${spec.l} units long`, `${spec.w} units wide`, `${spec.h} units tall`, 'How many cubes'],
        clueReason: `Multiply length × width × height (${dims}) to find the total volume in cubic units.`,
      };
    }

    case 'decimals-add-sub': {
      if (spec.op === 'add') {
        return {
          category: 'Money & Distance',
          scenario: `Jordan buys a sketchbook for $${spec.a} and colored pencils for $${spec.b}. How much does Jordan spend in total?`,
          cluePhrases: [`$${spec.a}`, `$${spec.b}`, 'in total'],
          clueReason: `Line up the decimal points and ADD to find the total cost.`,
        };
      }
      return {
        category: 'Money & Distance',
        scenario: `A water bottle held ${spec.a} liters before lunch. Students drank ${spec.b} liters. How many liters remain in the bottle?`,
        cluePhrases: [`${spec.a} liters`, `drank ${spec.b} liters`, 'remain'],
        clueReason: `Line up the decimal points (add placeholder zeros if needed) and SUBTRACT to find what remains.`,
      };
    }

    case 'decimals-multiply': {
      return {
        category: 'Area & Shopping',
        scenario: `A craft tile measures ${spec.a} meters wide by ${spec.b} meters long. What is the area of the tile in square meters?`,
        cluePhrases: [`${spec.a} meters wide`, `${spec.b} meters long`, 'area'],
        clueReason: `Multiply width × length (${spec.a} × ${spec.b}) and place the decimal using total decimal places.`,
      };
    }

    case 'decimals-divide': {
      return {
        category: 'Equal Sharing',
        scenario: `A ribbon measures ${spec.dividend} meters long. A teacher cuts it into equal pieces of ${spec.divisor} meters each. How many pieces does the teacher get?`,
        cluePhrases: [`${spec.dividend} meters long`, `equal pieces of ${spec.divisor} meters`],
        clueReason: `Splitting ${spec.dividend} into equal lengths of ${spec.divisor} means divide: ${spec.dividend} ÷ ${spec.divisor}.`,
      };
    }
  }
}
