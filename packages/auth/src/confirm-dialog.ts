import "./confirm-dialog.css";

// Centred replacement for window.confirm, which the browser pins to the top of the page. Escape answers "no".
export function confirmDialog(message: string): Promise<boolean> {
  return new Promise(resolve => {
    const dialog = document.createElement("dialog"), form = document.createElement("form"), text = document.createElement("p"), actions = document.createElement("div");
    dialog.className = "confirm-dialog";
    form.method = "dialog";
    text.textContent = message;
    for (const [value, label] of [["no", "Cancel"], ["yes", "OK"]]) {
      const button = document.createElement("button");
      button.value = value; button.textContent = label;
      actions.append(button);
    }
    form.append(text, actions); dialog.append(form);
    dialog.addEventListener("close", () => { dialog.remove(); resolve(dialog.returnValue === "yes"); });
    document.body.append(dialog);
    dialog.showModal();
  });
}
