var registers = {
  "EAX" : 0,  // addition
  "EBX" : 0,  
  "ECX" : 0,  // multiplication
  "EDX" : 0,  
  "CS"  : 0,  // line of code
  "DS"  : 0,  // current mem address
  "ESP" : 0, // stk pnt
  "EIP" : 0,  // ins pnt
  // flags
  "ZF"  : 0,
  "SF"  : 0, // sign flag
};

var memory = [];
for (var i = 0; i < 512; ++i, memory[i] = 0);

function parseNum(x) {
  if (x.match(/^\[(\d+h)\]/)) {
    return parseInt(x.replace(/\D/g, ''), 16);
  } else if (registers.hasOwnProperty(x)) {
    return registers[x];
  } else if (x.match(/^\d+/)) {
    return parseFloat(x);
  }
}

function getValue(_proc) {
  var proc = "" + _proc;
  if(proc.match(/^\[(\d+h)\]/)) {
    return parseInt(proc.replace(/\D/g, ''), 16);
  } else if (registers.hasOwnProperty(proc)) {
    return registers[proc];
  } else if(proc.match(/^\d+/)) {
    console.log(proc)
    return parseFloat(proc);
  }
}

function getArgs(line) {
  var where = line.split(/[\s,]/)[1].replace(/\s/g, '');
  var secondArg = line.split(/[\s,-]/);
  
  console.log(where)
          
  for (var j = 0; j < secondArg.length; j++) {
    if (!secondArg[j]) {
      secondArg.splice(j, 1);
    }
  }
  var to = undefined;
  if (secondArg[2] !== undefined ) {
    to = parseNum(secondArg[2]);
  }
  
  return [where, to];
}

function compile(code) {
  var stack = [];

  var code_spl = code.split(/\n/);
  var tree = [];
  
  for (var i = 0; i < code_spl.length; ++i) {
    
    var word = code_spl[i].match(/^\w+/);
    if (word) {
      switch(word[0].toUpperCase()) {
        case "MOV":
          var where = getArgs(code_spl[i])[0];
          var to = getArgs(code_spl[i])[1];
          
          console.log(getArgs(code_spl[i]))
          
          if (where.match(/^\[(\d+h)\]/)) {
            stack.push({
              type: "Memset",
              address: parseInt(where.replace(/\D/g, ''), 16),
              value: 0
            });
          } else {
            if (registers.hasOwnProperty(where.toUpperCase())) {
              stack.push({
                type: "Regset",
                register: where,
                value: 0
              });
            } else {
              // error
            }
          }
          var instruction = stack.pop();
          instruction.value = to;
          tree.push(instruction);
          
          break;
        case "CMP":
          var where = getArgs(code_spl[i])[0];
          var to = getArgs(code_spl[i])[1];
          
          tree.push({
            type: "Compare",
            param1: where,
            param2: to
          });

          
          break;
        case "ADD":
          var where = getArgs(code_spl[i])[0];
          var to = getArgs(code_spl[i])[1];
          
          tree.push({
            type: "Addition",
            param1: where,
            param2: to
          });
          
          break;
        case "SUB":
          var where = getArgs(code_spl[i])[0];
          var to = getArgs(code_spl[i])[1];
          
          tree.push({
            type: "Subtraction",
            param1: where,
            param2: to
          });
          
          break;
          
        case "JG":
          tree.push({
            type: "JG",
            where: getArgs(code_spl[i])[0]
          });
          break;
        case "JZ":
          tree.push({
            type: "JZ",
            where: getArgs(code_spl[i])[0]
          });
          break;
        case "JL":
          tree.push({
            type: "JL",
            where: getArgs(code_spl[i])[0]
          });
          break;
        case "JMP":
           tree.push({
            type: "JMP",
            where: getArgs(code_spl[i])[0]
          });
          break;
        default:
          if (/\s*:$/.test(code_spl[i])) {
            tree.push({
              type: "Label",
              name: code_spl[i].trim().slice(0, -1),
              line: i
            });
                  
            break;
          }
          

          break;
        }
        
      }
  }
  return tree;
}

function interpret(ast) {
 
  var labels = {};
  for (var i = 0; i < ast.length; ++i) {
    if (ast[i].type == "Label") {
      addPair(labels, ast[i].name, i);
    }
  }
  var j = 0;
  
  for (j = 0; j < ast.length; ++j) {
    var node = ast[j];
    switch(node.type) {
      case "Memset":
        memory[node.address] = getValue(node.value);
      
        break;
      case "Regset":
        registers[node.register] = getValue(node.value);
        
        break;
      case "Subtraction":
        registers.EAX = getValue(node.param1) - getValue(node.param2);
        
        break;
      case "Addition":
        registers.EAX = getValue(node.param1) + getValue(node.param2);
        
        break;
      case "Compare":
        var rhand = getValue(node.param2);
        if (rhand == undefined || !rhand) { rhand = 0; }
        
        var lhand = getValue(node.param1)
        
        if (lhand == rhand) {
          registers.ZF = 0;
          break;
        } else  {
          registers.ZF = lhand > rhand ? 1 : -1
        }

        break;
      case "JG":
        if (!registers.ZF && !registers.SF) {
          j = getValue(labels, node.where);
        }
        break;
      case "JZ":
        if (registers.ZF) {
          j = getValue(labels, node.where);
        }
        break;
      case "JMP":
        j = labels[node.where];
        break;
    }
  }
}

function update() {
  var str = "";
  for (var reg in registers) {
   str += reg + ": " + registers[reg] + '\n';
  }
  
  setText("registers", str);
}
update();

onEvent("run", "click", function( ) {
	interpret(compile(getText("write")));
	update();
});
