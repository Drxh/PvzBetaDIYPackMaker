(() => {
  // 场景节点对齐：与网格吸附分离，专门负责对齐已放置控件的边缘和中心线。
  function createControlAlignmentSnapper({ minimumThreshold = 4 } = {}) {
    function snapAxis(value, size, candidates, threshold) {
      const ownAnchors = [value, value + (size / 2), value + size];
      let best = null;

      candidates.forEach((candidate) => {
        const candidateAnchors = [candidate.start, candidate.start + (candidate.size / 2), candidate.start + candidate.size];
        ownAnchors.forEach((ownAnchor) => {
          candidateAnchors.forEach((candidateAnchor) => {
            const delta = candidateAnchor - ownAnchor;
            if (Math.abs(delta) > threshold) return;
            if (!best || Math.abs(delta) < Math.abs(best.delta)) best = { delta, candidate, position: candidateAnchor };
          });
        });
      });

      return best ? { value: value + best.delta, guide: best } : { value, guide: null };
    }

    function align({ x, y, width, height, nodes, excludeNodeId, threshold }) {
      const activeThreshold = Math.max(minimumThreshold, Number(threshold) || 0);
      const otherNodes = nodes.filter((node) => node.id !== excludeNodeId);
      const xCandidates = otherNodes.map((node) => ({ id: node.id, start: node.x, size: node.width, crossStart: node.y, crossSize: node.height }));
      const yCandidates = otherNodes.map((node) => ({ id: node.id, start: node.y, size: node.height, crossStart: node.x, crossSize: node.width }));
      const xResult = snapAxis(x, width, xCandidates, activeThreshold);
      const yResult = snapAxis(y, height, yCandidates, activeThreshold);
      return {
        x: xResult.value,
        y: yResult.value,
        guides: { x: xResult.guide, y: yResult.guide },
      };
    }

    return Object.freeze({ align });
  }

  window.PvzBetaDIYMaker = Object.assign(window.PvzBetaDIYMaker ?? {}, { createControlAlignmentSnapper });
})();
