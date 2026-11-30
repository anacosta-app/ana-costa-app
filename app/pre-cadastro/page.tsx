<select
  value={funcao}
  onChange={(e) => setFuncao(e.target.value)}
  className="border rounded-lg px-4 py-2"
>
  <option value="funcionario">Funcionário</option>
  <option value="terceirizado">Terceirizado</option>
  <option value="gerente">Gerente</option>
  <option value="ceo">CEO</option>
</select>
