// Rows and columns are zero-based. Mirror indices follow reading order.
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LEVELS = factory();
})(globalThis, function () {
  'use strict';

  return [
    {
      size: 5,
      sources: [[2,0,'E']],
      targets: [[0,2]],
      walls: [],
      mirrors: [[2,2,'\\']]
    },
    {
      size: 5,
      sources: [[3,0,'E']],
      targets: [[4,3]],
      walls: [[2,2]],
      mirrors: [[1,1,'\\'], [1,3,'\\'], [3,1,'\\']]
    },
    {
      size: 6,
      sources: [[2,0,'E']],
      targets: [[4,5]],
      walls: [[2,2], [2,3], [4,2], [5,4]],
      mirrors: [[1,1,'\\'], [1,4,'/'], [2,1,'\\'], [4,3,'/'], [4,4,'\\'], [5,1,'\\'], [5,3,'/']]
    },
    {
      size: 7,
      sources: [[6,2,'N'], [6,5,'N']],
      targets: [[4,0], [2,6]],
      walls: [[1,3], [2,1], [5,3], [5,6]],
      mirrors: [[0,0,'/'], [0,5,'\\'], [2,2,'\\'], [2,3,'/'], [2,5,'/'], [4,3,'/'], [4,5,'\\'], [4,6,'\\']]
    },
    {
      size: 7,
      sources: [[6,6,'N'], [6,4,'N']],
      targets: [[3,0], [5,0]],
      walls: [[0,1], [0,4], [6,3]],
      mirrors: [[1,1,'/'], [1,3,'/'], [1,4,'\\'], [1,6,'\\'], [3,1,'\\'], [3,6,'/'], [5,1,'\\'], [5,3,'/'], [5,6,'\\']]
    },
    {
      size: 8,
      sources: [[4,0,'E'], [7,4,'N'], [0,1,'S']],
      targets: [[0,5], [3,7], [6,7]],
      walls: [[1,3], [1,7], [2,2], [5,6], [6,1], [7,5]],
      mirrors: [[1,4,'/'], [1,5,'\\'], [1,6,'\\'], [3,1,'\\'], [3,6,'/'], [4,1,'/'], [4,2,'\\'], [4,6,'/'], [5,1,'\\'], [5,4,'\\'], [5,5,'\\'], [6,2,'\\']]
    }
  ];
});
