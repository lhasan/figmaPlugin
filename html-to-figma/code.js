// This plugin will convert HTML to Figma layers

// This file holds the main code for the plugin. It has access to the Figma API.
// This is the main function that Figma calls when the plugin is run.
figma.showUI(__html__);

// Resize the plugin window
figma.ui.resize(400, 400);

// Calls to "parent.postMessage" from within the HTML page will trigger this
// callback. The callback will be passed the "pluginMessage" property of the
// posted message.
figma.ui.onmessage = msg => {
  // One way of distinguishing between different types of messages sent from
  // your HTML page is to use an object with a "type" property like this.
  if (msg.type === 'create-layers') {
    const html = msg.html;

    // For the parser to work, it needs to be in the UI thread.
    // So we will ask the UI thread to parse the HTML and send it back.
    figma.ui.postMessage({ type: 'parse-html', html });
  }

  if (msg.type === 'parsed-html') {
    const nodes = [];
    const { htmlTree } = msg;

    // We'll create a frame to hold all the converted layers
    const parentFrame = figma.createFrame();
    parentFrame.name = "HTML to Figma";
    parentFrame.layoutMode = "VERTICAL";
    parentFrame.paddingTop = 10;
    parentFrame.paddingRight = 10;
    parentFrame.paddingBottom = 10;
    parentFrame.paddingLeft = 10;
    parentFrame.itemSpacing = 10;
    parentFrame.primaryAxisSizingMode = 'AUTO';
    parentFrame.counterAxisSizingMode = 'AUTO';


    // A recursive function to traverse the HTML tree and create figma layers
    async function htmlToFigmaLayers(node, parent) {
      if (node.type === 'text') {
        const text = await figma.loadFontAsync({ family: "Inter", style: "Regular" });
        const textNode = figma.createText();
        textNode.characters = node.content;
        parent.appendChild(textNode);
        return textNode;
      }

      if (node.type === 'element') {
        const frame = figma.createFrame();
        frame.name = node.tagName;
        frame.layoutMode = "VERTICAL";
        frame.primaryAxisSizingMode = 'AUTO';
        frame.counterAxisSizingMode = 'AUTO';
        parent.appendChild(frame);

        if(node.children) {
          for (const child of node.children) {
            await htmlToFigmaLayers(child, frame);
          }
        }
        return frame;
      }
    }

    (async () => {
      for (const child of htmlTree.children) {
        await htmlToFigmaLayers(child, parentFrame);
      }

      nodes.push(parentFrame);
      figma.currentPage.selection = nodes;
      figma.viewport.scrollAndZoomIntoView(nodes);

      // Let the user know we are done
      figma.notify('HTML converted to Figma layers');
      // figma.closePlugin();
    })();
  }

  // Make sure to close the plugin when you're done. Otherwise the plugin will
  // keep running, which shows the cancel button at the bottom of the screen.
  // figma.closePlugin();
};
